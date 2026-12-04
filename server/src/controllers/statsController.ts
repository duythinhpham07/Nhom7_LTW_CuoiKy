import type { Request, Response } from 'express';
import { Room } from '../models/Room.js';
import { Invoice } from '../models/Invoice.js';
import { Contract } from '../models/Contract.js';
import { MaintenanceRequest } from '../models/MaintenanceRequest.js';
import { Lead } from '../models/Lead.js';
import { currentUser } from '../middleware/auth.js';
import { currentPeriod, shiftPeriod } from '../utils/helpers.js';

export const overview = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const period = currentPeriod();
  const lastPeriod = shiftPeriod(period, -1);

  const [rooms, money, contracts, requests, leads, expiring] = await Promise.all([
    Room.aggregate([{ $match: { owner: _id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Invoice.aggregate([
      { $match: { owner: _id } },
      {
        $group: {
          _id: null,
          unpaidTotal: { $sum: { $cond: [{ $eq: ['$status', 'unpaid'] }, '$total', 0] } },
          overdueCount: {
            $sum: { $cond: [{ $and: [{ $eq: ['$status', 'unpaid'] }, { $lt: ['$dueDate', new Date()] }] }, 1, 0] },
          },
          lastBilled: { $sum: { $cond: [{ $eq: ['$period', lastPeriod] }, '$total', 0] } },
          lastCollected: {
            $sum: { $cond: [{ $and: [{ $eq: ['$period', lastPeriod] }, { $eq: ['$status', 'paid'] }] }, '$total', 0] },
          },
          thisBilled: { $sum: { $cond: [{ $eq: ['$period', period] }, '$total', 0] } },
        },
      },
    ]),
    Contract.countDocuments({ owner: _id, status: 'active' }),
    MaintenanceRequest.countDocuments({ owner: _id, status: { $in: ['new', 'in_progress'] } }),
    Lead.countDocuments({ owner: _id, status: 'new' }),
    Contract.find({
      owner: _id,
      status: 'active',
      endDate: { $gte: new Date(), $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
    })
      .populate('room', 'code')
      .populate('tenant', 'name')
      .select('code endDate room tenant')
      .sort({ endDate: 1 })
      .limit(5)
      .lean(),
  ]);

  const byStatus = Object.fromEntries(rooms.map((r) => [r._id, r.count]));
  const totalRooms = rooms.reduce((sum, r) => sum + r.count, 0);
  res.json({
    period,
    lastPeriod,
    rooms: {
      total: totalRooms,
      vacant: byStatus.vacant ?? 0,
      occupied: byStatus.occupied ?? 0,
      maintenance: byStatus.maintenance ?? 0,
      occupancyRate: totalRooms ? (byStatus.occupied ?? 0) / totalRooms : 0,
    },
    money: money[0] ?? { unpaidTotal: 0, overdueCount: 0, lastBilled: 0, lastCollected: 0, thisBilled: 0 },
    activeContracts: contracts,
    openRequests: requests,
    newLeads: leads,
    expiringContracts: expiring,
  });
};

export const revenue = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const months = Math.min(24, Math.max(3, Number(req.query.months) || 12));
  const end = currentPeriod();
  const start = shiftPeriod(end, -(months - 1));

  const rows = await Invoice.aggregate([
    { $match: { owner: _id, period: { $gte: start, $lte: end } } },
    { $unwind: '$lines' },
    {
      $group: {
        _id: '$period',
        billed: { $sum: '$lines.amount' },
        collected: { $sum: { $cond: [{ $eq: ['$status', 'paid'] }, '$lines.amount', 0] } },
        rent: { $sum: { $cond: [{ $eq: ['$lines.kind', 'rent'] }, '$lines.amount', 0] } },
        electric: { $sum: { $cond: [{ $eq: ['$lines.kind', 'electric'] }, '$lines.amount', 0] } },
        water: { $sum: { $cond: [{ $eq: ['$lines.kind', 'water'] }, '$lines.amount', 0] } },
        service: { $sum: { $cond: [{ $eq: ['$lines.kind', 'service'] }, '$lines.amount', 0] } },
        invoiceIds: { $addToSet: '$_id' },
      },
    },
    { $addFields: { invoices: { $size: '$invoiceIds' } } },
    { $project: { invoiceIds: 0 } },
    { $sort: { _id: 1 } },
  ]);

  const byPeriod = new Map(rows.map((r) => [r._id, r]));
  const series = Array.from({ length: months }, (_, i) => {
    const period = shiftPeriod(start, i);
    const row = byPeriod.get(period);
    return {
      period,
      billed: row?.billed ?? 0,
      collected: row?.collected ?? 0,
      rent: row?.rent ?? 0,
      electric: row?.electric ?? 0,
      water: row?.water ?? 0,
      service: row?.service ?? 0,
      invoices: row?.invoices ?? 0,
    };
  });
  res.json({ months, series });
};

export const debtors = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const items = await Invoice.aggregate([
    { $match: { owner: _id, status: 'unpaid' } },
    {
      $group: {
        _id: '$room',
        tenant: { $last: '$tenant' },
        property: { $first: '$property' },
        invoiceCount: { $sum: 1 },
        amount: { $sum: '$total' },
        oldestDue: { $min: '$dueDate' },
        periods: { $push: '$period' },
      },
    },
    {
      $lookup: {
        from: 'rooms',
        localField: '_id',
        foreignField: '_id',
        as: 'room',
        pipeline: [{ $project: { code: 1 } }],
      },
    },
    { $unwind: '$room' },
    {
      $lookup: {
        from: 'users',
        localField: 'tenant',
        foreignField: '_id',
        as: 'tenant',
        pipeline: [{ $project: { name: 1, phone: 1 } }],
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
    {
      $addFields: {
        daysOverdue: {
          $max: [0, { $dateDiff: { startDate: '$oldestDue', endDate: '$$NOW', unit: 'day' } }],
        },
      },
    },
    { $sort: { daysOverdue: -1, amount: -1 } },
  ]);
  res.json({ items, totalAmount: items.reduce((sum, d) => sum + d.amount, 0) });
};

export const occupancyByProperty = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const items = await Room.aggregate([
    { $match: { owner: _id } },
    {
      $group: {
        _id: '$property',
        total: { $sum: 1 },
        occupied: { $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] } },
        vacant: { $sum: { $cond: [{ $eq: ['$status', 'vacant'] }, 1, 0] } },
        maintenance: { $sum: { $cond: [{ $eq: ['$status', 'maintenance'] }, 1, 0] } },
        potentialRent: { $sum: '$price' },
        occupiedRent: { $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, '$price', 0] } },
      },
    },
    { $lookup: { from: 'properties', localField: '_id', foreignField: '_id', as: 'property', pipeline: [{ $project: { name: 1 } }] } },
    { $unwind: '$property' },
    { $addFields: { rate: { $cond: [{ $gt: ['$total', 0] }, { $divide: ['$occupied', '$total'] }, 0] } } },
    { $sort: { 'property.name': 1 } },
  ]);
  res.json({ items });
};
