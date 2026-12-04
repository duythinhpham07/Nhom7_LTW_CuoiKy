import type { Request, Response } from 'express';
import { Property } from '../models/Property.js';
import { Room } from '../models/Room.js';
import { Contract } from '../models/Contract.js';
import { currentUser } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { findOwnedProperty } from './ownership.js';

export const listProperties = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const items = await Property.aggregate([
    { $match: { owner: _id } },
    { $sort: { createdAt: 1 } },
    {
      $lookup: {
        from: 'rooms',
        localField: '_id',
        foreignField: 'property',
        as: 'rooms',
        pipeline: [{ $project: { status: 1 } }],
      },
    },
    {
      $addFields: {
        roomCount: { $size: '$rooms' },
        vacantCount: { $size: { $filter: { input: '$rooms', cond: { $eq: ['$$this.status', 'vacant'] } } } },
        occupiedCount: { $size: { $filter: { input: '$rooms', cond: { $eq: ['$$this.status', 'occupied'] } } } },
        maintenanceCount: {
          $size: { $filter: { input: '$rooms', cond: { $eq: ['$$this.status', 'maintenance'] } } },
        },
      },
    },
    { $project: { rooms: 0, __v: 0 } },
  ]);
  res.json({ items });
};

export const getProperty = async (req: Request, res: Response) => {
  const property = await findOwnedProperty(String(req.params.id), currentUser(req)._id);
  res.json({ property });
};

export const createProperty = async (req: Request, res: Response) => {
  const property = await Property.create({ ...req.body, owner: currentUser(req)._id });
  res.status(201).json({ property });
};

export const updateProperty = async (req: Request, res: Response) => {
  const property = await findOwnedProperty(String(req.params.id), currentUser(req)._id);
  property.set(req.body);
  await property.save();
  res.json({ property });
};

export const deleteProperty = async (req: Request, res: Response) => {
  const property = await findOwnedProperty(String(req.params.id), currentUser(req)._id);
  const active = await Contract.countDocuments({ property: property._id, status: 'active' });
  if (active > 0) {
    throw AppError.conflict(`Dãy trọ còn ${active} hợp đồng đang hiệu lực, hãy kết thúc hợp đồng trước khi xóa`);
  }
  await Room.deleteMany({ property: property._id });
  await property.deleteOne();
  res.json({ message: 'Đã xóa dãy trọ' });
};
