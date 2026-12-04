import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Contract } from '../models/Contract.js';
import { Room } from '../models/Room.js';
import { User } from '../models/User.js';
import { Invoice } from '../models/Invoice.js';
import { currentUser } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, getPaging, pageResult, toObjectId } from '../utils/helpers.js';
import { findOwnedRoom, sameId } from './ownership.js';

const nextContractCode = async (start: Date) => {
  const prefix = `HD${start.getFullYear()}${String(start.getMonth() + 1).padStart(2, '0')}`;
  const count = await Contract.countDocuments({ code: { $regex: `^${prefix}` } });
  return `${prefix}-${String(count + 1).padStart(3, '0')}`;
};

export const listContracts = async (req: Request, res: Response) => {
  const user = currentUser(req);
  const { page, limit, skip } = getPaging(req.query, 10, 100);
  const match: Record<string, unknown> = user.role === 'owner' ? { owner: user._id } : { tenant: user._id };
  if (req.query.status === 'active' || req.query.status === 'ended') match.status = req.query.status;
  if (req.query.property) match.property = toObjectId(req.query.property, 'Mã dãy trọ');

  const search: Record<string, unknown> = {};
  if (req.query.q) {
    const regex = { $regex: escapeRegex(String(req.query.q)), $options: 'i' };
    search.$or = [{ code: regex }, { 'tenant.name': regex }, { 'tenant.phone': regex }, { 'room.code': regex }];
  }

  const [result] = await Contract.aggregate([
    { $match: match },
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
        from: 'rooms',
        localField: 'room',
        foreignField: '_id',
        as: 'room',
        pipeline: [{ $project: { code: 1, floor: 1, area: 1, images: { $slice: ['$images', 1] } } }],
      },
    },
    { $unwind: '$room' },
    {
      $lookup: {
        from: 'properties',
        localField: 'property',
        foreignField: '_id',
        as: 'property',
        pipeline: [{ $project: { name: 1, address: 1 } }],
      },
    },
    { $unwind: '$property' },
    { $match: search },
    {
      $facet: {
        items: [{ $sort: { status: 1, startDate: -1 } }, { $skip: skip }, { $limit: limit }],
        total: [{ $count: 'count' }],
      },
    },
  ]);

  res.json(pageResult(result.items, result.total[0]?.count ?? 0, page, limit));
};

export const getContract = async (req: Request, res: Response) => {
  const user = currentUser(req);
  const contract = await Contract.findById(toObjectId(String(req.params.id), 'Mã hợp đồng'))
    .populate('tenant', 'name phone email idNumber hometown')
    .populate('owner', 'name phone email')
    .populate('room', 'code floor area price images amenities maxPeople')
    .populate('property', 'name address district electricMode electricPrice waterPrice serviceFee paymentDay bankInfo');
  if (!contract) throw AppError.notFound('Không tìm thấy hợp đồng');
  const isParty = sameId(contract.owner._id, user._id) || sameId(contract.tenant._id, user._id);
  if (!isParty) throw AppError.forbidden('Bạn không phải một bên của hợp đồng này');
  res.json({ contract });
};

export const getMyContract = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const contract = await Contract.findOne({ tenant: _id, status: 'active' })
    .populate('owner', 'name phone email')
    .populate('room', 'code floor area price images amenities maxPeople description')
    .populate('property', 'name address district electricMode electricPrice waterPrice serviceFee paymentDay bankInfo');
  res.json({ contract });
};

export const createContract = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const room = await findOwnedRoom(req.body.room, _id);

  if (room.status === 'maintenance') {
    throw AppError.conflict(`Phòng ${room.code} đang sửa, hãy chuyển về Trống trước khi tạo hợp đồng`);
  }
  const activeInRoom = await Contract.findOne({ room: room._id, status: 'active' }).populate('tenant', 'name').lean();
  if (activeInRoom || room.status === 'occupied') {
    const tenantName = (activeInRoom?.tenant as { name?: string } | undefined)?.name;
    throw AppError.conflict(
      `Phòng ${room.code} đang có hợp đồng hiệu lực${tenantName ? ` với ${tenantName}` : ''}, không thể tạo hợp đồng mới`,
    );
  }

  const tenant = await User.findById(toObjectId(req.body.tenant, 'Mã người thuê')).lean();
  if (!tenant || tenant.role !== 'tenant') throw AppError.badRequest('Người được chọn không phải tài khoản người thuê');

  const tenantActive = await Contract.findOne({ tenant: tenant._id, status: 'active' }).populate('room', 'code').lean();
  if (tenantActive) {
    const code = (tenantActive.room as { code?: string }).code;
    throw AppError.conflict(`${tenant.name} đang thuê phòng ${code}, kết thúc hợp đồng cũ trước`);
  }
  if (req.body.occupants > room.maxPeople) {
    throw AppError.badRequest('Số người ở vượt quá sức chứa của phòng', {
      occupants: `Phòng ${room.code} tối đa ${room.maxPeople} người`,
    });
  }

  const session = await mongoose.startSession();
  try {
    let created;
    await session.withTransaction(async () => {
      const code = await nextContractCode(req.body.startDate);
      [created] = await Contract.create(
        [
          {
            ...req.body,
            code,
            rent: req.body.rent ?? room.price,
            room: room._id,
            property: room.property,
            owner: _id,
            tenant: tenant._id,
            status: 'active',
          },
        ],
        { session },
      );
      await Room.updateOne({ _id: room._id, status: 'vacant' }, { status: 'occupied' }, { session });
    });
    res.status(201).json({ contract: created });
  } finally {
    await session.endSession();
  }
};

export const updateContract = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const contract = await Contract.findById(toObjectId(String(req.params.id), 'Mã hợp đồng'));
  if (!contract) throw AppError.notFound('Không tìm thấy hợp đồng');
  if (!sameId(contract.owner, _id)) throw AppError.forbidden();
  if (contract.status !== 'active') throw AppError.conflict('Hợp đồng đã kết thúc, không thể sửa');
  if (req.body.endDate && req.body.endDate <= contract.startDate) {
    throw AppError.badRequest('Ngày kết thúc phải sau ngày bắt đầu', { endDate: 'Phải sau ngày bắt đầu' });
  }
  contract.set(req.body);
  await contract.save();
  res.json({ contract });
};

export const endContract = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const contract = await Contract.findById(toObjectId(String(req.params.id), 'Mã hợp đồng'));
  if (!contract) throw AppError.notFound('Không tìm thấy hợp đồng');
  if (!sameId(contract.owner, _id)) throw AppError.forbidden();
  if (contract.status === 'ended') throw AppError.conflict('Hợp đồng này đã kết thúc trước đó');

  const unpaid = await Invoice.countDocuments({ contract: contract._id, status: 'unpaid' });
  if (unpaid > 0 && req.body?.force !== true) {
    throw AppError.conflict(`Người thuê còn ${unpaid} hóa đơn chưa thanh toán`, { unpaid });
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      contract.status = 'ended';
      contract.endedAt = new Date();
      await contract.save({ session });
      await Room.updateOne({ _id: contract.room }, { status: 'vacant' }, { session });
    });
  } finally {
    await session.endSession();
  }
  res.json({ contract });
};
