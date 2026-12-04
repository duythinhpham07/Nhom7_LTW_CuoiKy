import type { Request, Response } from 'express';
import { Room, ROOM_STATUSES } from '../models/Room.js';
import { Contract } from '../models/Contract.js';
import { currentUser } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, getPaging, pageResult, toObjectId } from '../utils/helpers.js';
import { findOwnedProperty, findOwnedRoom } from './ownership.js';

export const listRooms = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const { page, limit, skip } = getPaging(req.query, 12, 200);
  const filter: Record<string, unknown> = { owner: _id };

  if (req.query.property) filter.property = toObjectId(req.query.property, 'Mã dãy trọ');
  if (req.query.status) {
    const statuses = String(req.query.status)
      .split(',')
      .filter((s) => (ROOM_STATUSES as readonly string[]).includes(s));
    if (statuses.length) filter.status = { $in: statuses };
  }
  if (req.query.q) filter.code = { $regex: escapeRegex(String(req.query.q)), $options: 'i' };

  const [items, total] = await Promise.all([
    Room.find(filter).populate('property', 'name').sort({ property: 1, floor: 1, code: 1 }).skip(skip).limit(limit).lean(),
    Room.countDocuments(filter),
  ]);

  const roomIds = items.map((room) => room._id);
  const contracts = await Contract.find({ room: { $in: roomIds }, status: 'active' })
    .populate('tenant', 'name phone')
    .select('room tenant endDate code')
    .lean();
  const byRoom = new Map(contracts.map((c) => [String(c.room), c]));
  const withTenant = items.map((room) => ({ ...room, activeContract: byRoom.get(String(room._id)) ?? null }));

  res.json(pageResult(withTenant, total, page, limit));
};

export const getRoom = async (req: Request, res: Response) => {
  const room = await findOwnedRoom(String(req.params.id), currentUser(req)._id);
  await room.populate('property', 'name address electricPrice waterPrice serviceFee electricMode');
  const contracts = await Contract.find({ room: room._id })
    .populate('tenant', 'name phone email')
    .sort({ startDate: -1 })
    .lean();
  res.json({ room, contracts });
};

export const createRoom = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const property = await findOwnedProperty(req.body.property, _id);
  const room = await Room.create({ ...req.body, property: property._id, owner: _id, status: 'vacant' });
  res.status(201).json({ room });
};

export const updateRoom = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const room = await findOwnedRoom(String(req.params.id), _id);
  if (String(room.property) !== req.body.property) {
    await findOwnedProperty(req.body.property, _id);
    if (room.status === 'occupied') throw AppError.conflict('Không thể chuyển phòng đang cho thuê sang dãy khác');
  }
  const { status: _ignored, ...rest } = req.body;
  room.set(rest);
  await room.save();
  res.json({ room });
};

export const updateRoomStatus = async (req: Request, res: Response) => {
  const room = await findOwnedRoom(String(req.params.id), currentUser(req)._id);
  if (room.status === 'occupied') {
    throw AppError.conflict('Phòng đang có hợp đồng, trạng thái sẽ tự đổi khi kết thúc hợp đồng');
  }
  room.status = req.body.status;
  await room.save();
  res.json({ room });
};

export const deleteRoom = async (req: Request, res: Response) => {
  const room = await findOwnedRoom(String(req.params.id), currentUser(req)._id);
  const contracts = await Contract.countDocuments({ room: room._id });
  if (contracts > 0) {
    throw AppError.conflict('Phòng đã có lịch sử hợp đồng nên không thể xóa, hãy chuyển sang trạng thái Đang sửa');
  }
  await room.deleteOne();
  res.json({ message: 'Đã xóa phòng' });
};
