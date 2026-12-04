import type { Request, Response } from 'express';
import { Lead, LEAD_STATUSES } from '../models/Lead.js';
import { Room } from '../models/Room.js';
import { currentUser } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { getPaging, pageResult, toObjectId } from '../utils/helpers.js';
import { sameId } from './ownership.js';

export const createLead = async (req: Request, res: Response) => {
  const room = await Room.findById(toObjectId(req.body.room, 'Mã phòng')).lean();
  if (!room || room.status !== 'vacant') throw AppError.notFound('Phòng này không còn trống');
  const duplicated = await Lead.exists({
    room: room._id,
    phone: req.body.phone,
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
  });
  if (duplicated) throw AppError.conflict('Bạn đã để lại thông tin cho phòng này hôm nay, chủ trọ sẽ sớm liên hệ');
  const lead = await Lead.create({ ...req.body, room: room._id, property: room.property, owner: room.owner });
  res.status(201).json({ lead: { _id: lead._id, name: lead.name }, message: 'Đã gửi thông tin, chủ trọ sẽ gọi lại cho bạn' });
};

export const listLeads = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const { page, limit, skip } = getPaging(req.query, 20, 100);
  const filter: Record<string, unknown> = { owner: _id };
  if ((LEAD_STATUSES as readonly string[]).includes(String(req.query.status))) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    Lead.find(filter)
      .populate('room', 'code price status')
      .populate('property', 'name')
      .sort({ status: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Lead.countDocuments(filter),
  ]);
  res.json(pageResult(items, total, page, limit));
};

const ownedLead = async (req: Request) => {
  const lead = await Lead.findById(toObjectId(String(req.params.id), 'Mã liên hệ'));
  if (!lead) throw AppError.notFound('Không tìm thấy liên hệ');
  if (!sameId(lead.owner, currentUser(req)._id)) throw AppError.forbidden();
  return lead;
};

export const updateLead = async (req: Request, res: Response) => {
  const lead = await ownedLead(req);
  lead.status = req.body.status;
  await lead.save();
  res.json({ lead });
};

export const deleteLead = async (req: Request, res: Response) => {
  const lead = await ownedLead(req);
  await lead.deleteOne();
  res.json({ message: 'Đã xóa liên hệ' });
};
