import type { Request, Response } from 'express';
import mongoose, { type Types } from 'mongoose';
import { Invoice } from '../models/Invoice.js';
import { MeterReading } from '../models/MeterReading.js';
import { Contract } from '../models/Contract.js';
import { Property } from '../models/Property.js';
import { currentUser } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { PERIOD_REGEX, escapeRegex, formatPeriod, getPaging, pageResult, toObjectId } from '../utils/helpers.js';
import { buildInvoiceLines, dueDateFor } from '../services/billing.js';
import { renderInvoicePdf, type PrintableInvoice } from '../services/pdf.js';
import { sendReminderMail } from '../services/mail.js';
import { sameId } from './ownership.js';

const SORT_FIELDS: Record<string, string> = { period: 'period', total: 'total', dueDate: 'dueDate', room: 'room.code' };

export const listInvoices = async (req: Request, res: Response) => {
  const user = currentUser(req);
  const { page, limit, skip } = getPaging(req.query, 10, 100);
  const match: Record<string, unknown> = user.role === 'owner' ? { owner: user._id } : { tenant: user._id };

  if (req.query.period && PERIOD_REGEX.test(String(req.query.period))) match.period = String(req.query.period);
  if (req.query.status === 'unpaid' || req.query.status === 'paid') match.status = req.query.status;
  if (req.query.status === 'overdue') {
    match.status = 'unpaid';
    match.dueDate = { $lt: new Date() };
  }
  if (req.query.property && user.role === 'owner') match.property = toObjectId(req.query.property, 'Mã dãy trọ');
  if (req.query.contract) match.contract = toObjectId(req.query.contract, 'Mã hợp đồng');

  const search: Record<string, unknown> = {};
  if (req.query.q) {
    const regex = { $regex: escapeRegex(String(req.query.q)), $options: 'i' };
    search.$or = [{ code: regex }, { 'room.code': regex }, { 'tenant.name': regex }];
  }

  const sortField = SORT_FIELDS[String(req.query.sort)] ?? 'period';
  const sortDir = req.query.order === 'asc' ? 1 : -1;

  const [result] = await Invoice.aggregate([
    { $match: match },
    {
      $lookup: {
        from: 'rooms',
        localField: 'room',
        foreignField: '_id',
        as: 'room',
        pipeline: [{ $project: { code: 1, floor: 1 } }],
      },
    },
    { $unwind: '$room' },
    {
      $lookup: {
        from: 'users',
        localField: 'tenant',
        foreignField: '_id',
        as: 'tenant',
        pipeline: [{ $project: { name: 1, phone: 1, email: 1 } }],
      },
    },
    { $unwind: '$tenant' },
    {
      $lookup: {
        from: 'properties',
        localField: 'property',
        foreignField: '_id',
        as: 'property',
        pipeline: [{ $project: { name: 1 } }],
      },
    },
    { $unwind: '$property' },
    { $match: search },
    {
      $facet: {
        items: [
          { $sort: { [sortField]: sortDir, _id: 1 } },
          { $skip: skip },
          { $limit: limit },
          { $project: { lines: 0, __v: 0 } },
        ],
        total: [{ $count: 'count' }],
        summary: [
          {
            $group: {
              _id: null,
              amount: { $sum: '$total' },
              paid: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$total', 0] } },
              unpaid: { $sum: { $cond: [{ $eq: ['$status', 'unpaid'] }, '$total', 0] } },
            },
          },
        ],
      },
    },
  ]);

  res.json({
    ...pageResult(result.items, result.total[0]?.count ?? 0, page, limit),
    summary: result.summary[0] ?? { amount: 0, paid: 0, unpaid: 0 },
  });
};

const loadInvoiceFor = async (req: Request) => {
  const user = currentUser(req);
  const invoice = await Invoice.findById(toObjectId(String(req.params.id), 'Mã hóa đơn'))
    .populate('room', 'code floor area')
    .populate('tenant', 'name phone email')
    .populate('owner', 'name phone email')
    .populate('property', 'name address district electricMode paymentDay bankInfo')
    .populate('contract', 'code occupants');
  if (!invoice) throw AppError.notFound('Không tìm thấy hóa đơn');
  const allowed = user.role === 'owner' ? sameId(invoice.owner._id, user._id) : sameId(invoice.tenant._id, user._id);
  if (!allowed) {
    throw AppError.forbidden(
      user.role === 'tenant' ? 'Bạn chỉ được xem hóa đơn của phòng mình' : 'Hóa đơn này không thuộc dãy trọ của bạn',
    );
  }
  return invoice;
};

export const getInvoice = async (req: Request, res: Response) => {
  const invoice = await loadInvoiceFor(req);
  res.json({ invoice });
};

export const invoicePdf = async (req: Request, res: Response) => {
  const invoice = await loadInvoiceFor(req);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${invoice.code}.pdf"`);
  renderInvoicePdf(invoice.toObject() as unknown as PrintableInvoice, res);
};

const invoiceCode = (period: string, roomCode: string, propertyId: Types.ObjectId) =>
  `HD-${period.replace('-', '')}-${String(propertyId).slice(-4).toUpperCase()}-${roomCode}`;

export const generateInvoices = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const { period } = req.body;
  const filter: Record<string, unknown> = { owner: _id, period };
  if (req.body.property) filter.property = toObjectId(req.body.property, 'Mã dãy trọ');

  const readings = await MeterReading.find(filter).lean();
  if (!readings.length) {
    throw AppError.badRequest(`Chưa có chỉ số điện nước nào cho kỳ ${formatPeriod(period)}, hãy nhập chỉ số trước`);
  }

  const existing = new Set(
    (await Invoice.find({ room: { $in: readings.map((r) => r.room) }, period }).select('room').lean()).map((i) =>
      String(i.room),
    ),
  );
  const pending = readings.filter((r) => !existing.has(String(r.room)));
  if (!pending.length) {
    throw AppError.conflict(`Tất cả phòng đã có hóa đơn kỳ ${formatPeriod(period)}, mỗi phòng chỉ có 1 hóa đơn mỗi tháng`);
  }

  const contracts = await Contract.find({ _id: { $in: pending.map((r) => r.contract) } })
    .populate<{ room: { _id: Types.ObjectId; code: string } }>('room', 'code')
    .lean();
  const properties = await Property.find({ _id: { $in: pending.map((r) => r.property) } }).lean();
  const contractById = new Map(contracts.map((c) => [String(c._id), c]));
  const propertyById = new Map(properties.map((p) => [String(p._id), p]));

  const docs = pending.map((reading) => {
    const contract = contractById.get(String(reading.contract));
    const property = propertyById.get(String(reading.property));
    if (!contract || !property) throw new Error('Thiếu dữ liệu hợp đồng hoặc dãy trọ');
    const bill = buildInvoiceLines({
      rent: contract.rent,
      electricOld: reading.electricOld,
      electricNew: reading.electricNew,
      waterOld: reading.waterOld,
      waterNew: reading.waterNew,
      electricMode: property.electricMode as 'flat' | 'tiered',
      electricPrice: property.electricPrice,
      waterPrice: property.waterPrice,
      serviceFee: property.serviceFee,
      occupants: contract.occupants,
    });
    return {
      code: invoiceCode(period, contract.room.code, property._id),
      room: reading.room,
      property: reading.property,
      owner: _id,
      tenant: contract.tenant,
      contract: contract._id,
      reading: reading._id,
      period,
      ...bill,
      dueDate: dueDateFor(period, property.paymentDay, new Date()),
    };
  });

  const session = await mongoose.startSession();
  let created: Awaited<ReturnType<typeof Invoice.insertMany>> = [];
  try {
    await session.withTransaction(async () => {
      created = await Invoice.insertMany(docs, { session, ordered: true });
    });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      throw AppError.conflict(`Hóa đơn kỳ ${formatPeriod(period)} vừa được phát hành ở một phiên khác, hãy tải lại trang`);
    }
    throw error;
  } finally {
    await session.endSession();
  }
  res.status(201).json({
    message: `Đã phát hành ${created.length} hóa đơn kỳ ${formatPeriod(period)}`,
    created: created.length,
    skipped: existing.size,
    total: created.reduce((sum, inv) => sum + inv.total, 0),
  });
};

const ownedInvoice = async (req: Request) => {
  const { _id } = currentUser(req);
  const invoice = await Invoice.findById(toObjectId(String(req.params.id), 'Mã hóa đơn'));
  if (!invoice) throw AppError.notFound('Không tìm thấy hóa đơn');
  if (!sameId(invoice.owner, _id)) throw AppError.forbidden('Hóa đơn này không thuộc dãy trọ của bạn');
  return invoice;
};

const transitionInvoice = async (req: Request, from: 'paid' | 'unpaid', update: Record<string, unknown>) => {
  const invoice = await ownedInvoice(req);
  const updated = await Invoice.findOneAndUpdate({ _id: invoice._id, status: from }, { $set: update }, { new: true });
  if (!updated) {
    throw AppError.conflict(
      from === 'unpaid' ? `Hóa đơn ${invoice.code} đã được thu trước đó` : 'Hóa đơn đang ở trạng thái chưa thu',
    );
  }
  return updated;
};

export const payInvoice = async (req: Request, res: Response) => {
  const invoice = await transitionInvoice(req, 'unpaid', {
    status: 'paid',
    paidAt: new Date(),
    paymentMethod: req.body.paymentMethod,
  });
  res.json({ invoice });
};

export const unpayInvoice = async (req: Request, res: Response) => {
  const invoice = await transitionInvoice(req, 'paid', { status: 'unpaid', paidAt: null, paymentMethod: null });
  res.json({ invoice });
};

export const deleteInvoice = async (req: Request, res: Response) => {
  const invoice = await ownedInvoice(req);
  const { deletedCount } = await Invoice.deleteOne({ _id: invoice._id, status: 'unpaid' });
  if (!deletedCount) throw AppError.conflict('Không thể xóa hóa đơn đã thu tiền');
  res.json({ message: `Đã hủy hóa đơn ${invoice.code}, bạn có thể sửa chỉ số và phát hành lại` });
};

export const remindInvoice = async (req: Request, res: Response) => {
  const invoice = await ownedInvoice(req);
  if (invoice.status === 'paid') throw AppError.conflict('Hóa đơn đã thanh toán, không cần nhắc');
  await invoice.populate([
    { path: 'tenant', select: 'name email' },
    { path: 'room', select: 'code' },
    { path: 'property', select: 'name bankInfo' },
    { path: 'owner', select: 'name phone' },
  ]);
  const result = await sendReminderMail(invoice.toObject());
  invoice.remindedAt = new Date();
  invoice.reminderCount += 1;
  await invoice.save();
  res.json({ message: `Đã gửi email nhắc nợ tới ${result.to}`, previewUrl: result.previewUrl });
};

export const remindAllOverdue = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const overdue = await Invoice.find({ owner: _id, status: 'unpaid', dueDate: { $lt: new Date() } }).populate([
    { path: 'tenant', select: 'name email' },
    { path: 'room', select: 'code' },
    { path: 'property', select: 'name bankInfo' },
    { path: 'owner', select: 'name phone' },
  ]);
  if (!overdue.length) throw AppError.badRequest('Không có hóa đơn nào quá hạn');
  const previews: string[] = [];
  for (const invoice of overdue) {
    const result = await sendReminderMail(invoice.toObject());
    if (result.previewUrl) previews.push(result.previewUrl);
    invoice.remindedAt = new Date();
    invoice.reminderCount += 1;
    await invoice.save();
  }
  res.json({ message: `Đã gửi ${overdue.length} email nhắc nợ`, count: overdue.length, previewUrl: previews[0] });
};
