import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Contract } from '../models/Contract.js';
import { currentUser } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/helpers.js';

export const listTenants = async (req: Request, res: Response) => {
  const { _id } = currentUser(req);
  const contractTenantIds = await Contract.distinct('tenant', { owner: _id });
  const filter: Record<string, unknown> = {
    role: 'tenant',
    $or: [{ createdBy: _id }, { _id: { $in: contractTenantIds } }],
  };
  if (req.query.q) {
    const regex = { $regex: escapeRegex(String(req.query.q)), $options: 'i' };
    filter.$and = [{ $or: [{ name: regex }, { phone: regex }, { email: regex }] }];
  }
  const tenants = await User.find(filter).sort({ name: 1 }).limit(100).lean();
  const active = await Contract.find({
    owner: _id,
    tenant: { $in: tenants.map((t) => t._id) },
    status: 'active',
  })
    .populate('room', 'code')
    .select('tenant room')
    .lean();
  const activeByTenant = new Map(active.map((c) => [String(c.tenant), c]));
  res.json({
    items: tenants.map(({ passwordHash: _p, __v: _v, ...tenant }) => ({
      ...tenant,
      activeContract: activeByTenant.get(String(tenant._id)) ?? null,
    })),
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
