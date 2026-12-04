import type { Request, Response } from 'express';
import type { Types } from 'mongoose';
import { Contract } from '../models/Contract.js';
import { MeterReading } from '../models/MeterReading.js';
import { Invoice } from '../models/Invoice.js';
import { currentUser } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { PERIOD_REGEX, currentPeriod, formatPeriod, toObjectId } from '../utils/helpers.js';

export interface SheetRow {
  room: { _id: Types.ObjectId; code: string; floor: number };
  property: { _id: Types.ObjectId; name: string };
  contract: { _id: Types.ObjectId; code: string; occupants: number };
  tenant: { _id: Types.ObjectId; name: string };
  electricOld: number;
  waterOld: number;
  electricNew: number | null;
  waterNew: number | null;
  readingId: Types.ObjectId | null;
  invoiced: boolean;
  previousElectricUsed: number | null;
  previousWaterUsed: number | null;
}

const periodEnd = (period: string) => {
  const [year, month] = period.split('-').map(Number);
  return new Date(year, month, 0, 23, 59, 59);
};

export const buildSheet = async (ownerId: Types.ObjectId, period: string, propertyId?: Types.ObjectId) => {
  const filter: Record<string, unknown> = { owner: ownerId, status: 'active', startDate: { $lte: periodEnd(period) } };
  if (propertyId) filter.property = propertyId;

  const contracts = await Contract.find(filter)
    .populate<{ room: { _id: Types.ObjectId; code: string; floor: number } }>('room', 'code floor')
    .populate<{ property: { _id: Types.ObjectId; name: string } }>('property', 'name')
    .populate<{ tenant: { _id: Types.ObjectId; name: string } }>('tenant', 'name')
    .lean();

  const contractIds = contracts.map((c) => c._id);
  const roomIds = contracts.map((c) => c.room._id);

  const [previous, current, invoices] = await Promise.all([
    MeterReading.aggregate([
      { $match: { contract: { $in: contractIds }, period: { $lt: period } } },
      { $sort: { period: -1 } },
      { $group: { _id: '$contract', reading: { $first: '$$ROOT' } } },
    ]),
    MeterReading.find({ room: { $in: roomIds }, period }).lean(),
    Invoice.find({ room: { $in: roomIds }, period }).select('room').lean(),
  ]);

  const prevByContract = new Map(previous.map((p) => [String(p._id), p.reading]));
  const currentByRoom = new Map(current.map((r) => [String(r.room), r]));
  const invoicedRooms = new Set(invoices.map((i) => String(i.room)));

  const rows: SheetRow[] = contracts.map((c) => {
    const prev = prevByContract.get(String(c._id));
    const now = currentByRoom.get(String(c.room._id));
    return {
      room: c.room,
      property: c.property,
      contract: { _id: c._id, code: c.code, occupants: c.occupants },
      tenant: c.tenant,
      electricOld: now?.electricOld ?? prev?.electricNew ?? c.startElectric,
      waterOld: now?.waterOld ?? prev?.waterNew ?? c.startWater,
      electricNew: now?.electricNew ?? null,
      waterNew: now?.waterNew ?? null,
      readingId: now?._id ?? null,
      invoiced: invoicedRooms.has(String(c.room._id)),
      previousElectricUsed: prev ? prev.electricNew - prev.electricOld : null,
      previousWaterUsed: prev ? prev.waterNew - prev.waterOld : null,
    };
  });

  rows.sort((a, b) => a.property.name.localeCompare(b.property.name, 'vi') || a.room.code.localeCompare(b.room.code, 'vi', { numeric: true }));
  return rows;
};

const ensurePeriod = (value: unknown) => {
  const period = String(value ?? currentPeriod());
  if (!PERIOD_REGEX.test(period)) throw AppError.badRequest('Kỳ phải có dạng YYYY-MM');
  if (period > currentPeriod()) throw AppError.badRequest(`Chưa đến kỳ ${formatPeriod(period)}, không thể nhập chỉ số`);
  return period;
};

export const getSheet = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const period = ensurePeriod(req.query.period);
  const propertyId = req.query.property ? toObjectId(req.query.property, 'Mã dãy trọ') : undefined;
  const rows = await buildSheet(_id, period, propertyId);
  res.json({ period, rows });
};

const parseReading = (value: unknown) => {
  if (value === '' || value === null || value === undefined) return { error: 'Chưa nhập chỉ số' };
  const n = Number(value);
  if (!Number.isFinite(n)) return { error: 'Chỉ số phải là số' };
  if (!Number.isInteger(n)) return { error: 'Chỉ số phải là số nguyên' };
  if (n < 0) return { error: 'Chỉ số không được âm' };
  return { value: n };
};

export const saveBulk = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const period = ensurePeriod(req.body.period);
  const rows: { room: string; electricNew: unknown; waterNew: unknown }[] = req.body.rows;

  const sheet = await buildSheet(_id, period);
  const sheetByRoom = new Map(sheet.map((row) => [String(row.room._id), row]));

  const errors: Record<string, Record<string, string>> = {};
  const valid: { row: SheetRow; electricNew: number; waterNew: number }[] = [];
  const seen = new Set<string>();

  for (const input of rows) {
    const rowErrors: Record<string, string> = {};
    const row = sheetByRoom.get(input.room);
    if (!row) {
      errors[input.room] = { room: 'Phòng không có hợp đồng hiệu lực trong kỳ này hoặc không thuộc quyền của bạn' };
      continue;
    }
    if (seen.has(input.room)) {
      errors[input.room] = { room: `Phòng ${row.room.code} bị gửi trùng` };
      continue;
    }
    seen.add(input.room);
    if (row.invoiced) {
      errors[input.room] = { room: `Phòng ${row.room.code} đã phát hành hóa đơn kỳ ${formatPeriod(period)}, không sửa được` };
      continue;
    }

    const electric = parseReading(input.electricNew);
    const water = parseReading(input.waterNew);
    if (electric.error) rowErrors.electricNew = electric.error;
    else if (electric.value! < row.electricOld) rowErrors.electricNew = `Nhỏ hơn số cũ (${row.electricOld})`;
    else if (electric.value! - row.electricOld > 3000) rowErrors.electricNew = 'Tiêu thụ trên 3.000 kWh, kiểm tra lại';

    if (water.error) rowErrors.waterNew = water.error;
    else if (water.value! < row.waterOld) rowErrors.waterNew = `Nhỏ hơn số cũ (${row.waterOld})`;
    else if (water.value! - row.waterOld > 300) rowErrors.waterNew = 'Tiêu thụ trên 300 m³, kiểm tra lại';

    if (Object.keys(rowErrors).length) errors[input.room] = rowErrors;
    else valid.push({ row, electricNew: electric.value!, waterNew: water.value! });
  }

  const errorCount = Object.keys(errors).length;
  if (errorCount > 0) {
    throw AppError.badRequest(`Có ${errorCount} dòng chưa hợp lệ, chưa lưu dòng nào`, errors);
  }

  await MeterReading.bulkWrite(
    valid.map(({ row, electricNew, waterNew }) => ({
      updateOne: {
        filter: { room: row.room._id, period },
        update: {
          $set: {
            electricOld: row.electricOld,
            waterOld: row.waterOld,
            electricNew,
            waterNew,
            contract: row.contract._id,
            property: row.property._id,
            owner: _id,
            recordedAt: new Date(),
          },
        },
        upsert: true,
      },
    })),
  );

  const updated = await buildSheet(_id, period);
  res.json({ message: `Đã lưu chỉ số ${valid.length} phòng kỳ ${formatPeriod(period)}`, period, rows: updated });
};
