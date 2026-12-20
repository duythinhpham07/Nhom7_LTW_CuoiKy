import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Contract } from '../models/Contract.js';
import { currentUser } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, getPaging, pageResult } from '../utils/helpers.js';

export const listTenants = async (req: Request, res: Response) => {
  const { _id: owner } = currentUser(req);
  const { page, limit, skip } = getPaging(req.query, 100, 100);
  const { q, living } = req.query;
  const [knownIds, livingIds] = await Promise.all([
    Contract.distinct('tenant', { owner }),
    Contract.distinct('tenant', { owner, status: 'active' }),
  ]);

  const base: Record<string, unknown> = {
    role: 'tenant',
    $or: [{ createdBy: owner }, { _id: { $in: knownIds } }],
  };
  if (q) {
    const regex = { $regex: escapeRegex(String(q)), $options: 'i' };
    base.$and = [{ $or: [{ name: regex }, { phone: regex }, { email: regex }] }];
  }

  const occupied = { ...base, _id: { $in: livingIds } };
  const free = { ...base, _id: { $nin: livingIds } };
  const filter = living === 'yes' ? occupied : living === 'no' ? free : base;
  const [tenants, total, livingCount] = await Promise.all([
    User.find(filter).select('-passwordHash -__v').sort({ name: 1, _id: 1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(base),
    User.countDocuments(occupied),
  ]);

  const contracts = await Contract.find({
    owner,
    status: 'active',
    tenant: { $in: tenants.map((tenant) => tenant._id) },
  })
    .select('tenant room')
    .populate('room', 'code')
    .lean();
  const byTenant = new Map(contracts.map((contract) => [String(contract.tenant), contract]));
  const items = tenants.map((tenant) => ({
    ...tenant,
    activeContract: byTenant.get(String(tenant._id)) ?? null,
  }));
  const filteredTotal = living === 'yes' ? livingCount : living === 'no' ? total - livingCount : total;
  res.json({
    ...pageResult(items, filteredTotal, page, limit),
    summary: { total, living: livingCount },
  });
};

export const lookupTenant = async (req: Request, res: Response) => {
  const keyword = String(req.query.keyword ?? '').trim().toLowerCase();
  if (!keyword) throw AppError.badRequest('Nhập email hoặc số điện thoại để tìm');
  const tenant = await User.findOne({ role: 'tenant', $or: [{ email: keyword }, { phone: keyword }] })
    .select('name phone email')
    .lean();
  if (!tenant) throw AppError.notFound('Chưa có người thuê nào dùng email hoặc số điện thoại này');
  res.json({ tenant });
};

export const createTenant = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const { password, ...data } = req.body;
  const existed = await User.findOne({ $or: [{ email: data.email }, { phone: data.phone }] }).lean();
  if (existed) {
    throw AppError.conflict('Email hoặc số điện thoại đã có tài khoản, hãy tìm và chọn người thuê đó', {
      [existed.email === data.email ? 'email' : 'phone']: 'Đã có tài khoản dùng thông tin này',
    });
  }
  const tenant = await User.create({
    ...data,
    role: 'tenant',
    createdBy: _id,
    passwordHash: await bcrypt.hash(password, 10),
  });
  res.status(201).json({ tenant });
};
