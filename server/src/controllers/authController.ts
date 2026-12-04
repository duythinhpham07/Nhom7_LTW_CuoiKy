import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { currentUser, signToken } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';

export const register = async (req: Request, res: Response) => {
  const { name, email, phone, password, role } = req.body;
  const existed = await User.findOne({ $or: [{ email }, { phone }] }).lean();
  if (existed) {
    const field = existed.email === email ? 'email' : 'phone';
    throw AppError.conflict('Tài khoản đã tồn tại', {
      [field]: field === 'email' ? 'Email này đã được đăng ký' : 'Số điện thoại này đã được đăng ký',
    });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, phone, role, passwordHash });
  res.status(201).json({ token: signToken(user.id, user.role), user });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !ok) {
    throw AppError.unauthorized('Email hoặc mật khẩu không đúng');
  }
  res.json({ token: signToken(user.id, user.role), user });
};

export const me = async (req: Request, res: Response) => {
  const user = await User.findById(currentUser(req).id);
  if (!user) throw AppError.notFound('Không tìm thấy tài khoản');
  res.json({ user });
};

export const updateMe = async (req: Request, res: Response) => {
  const { id } = currentUser(req);
  const { phone } = req.body;
  const taken = await User.exists({ phone, _id: { $ne: id } });
  if (taken) throw AppError.conflict('Số điện thoại đã được sử dụng', { phone: 'Số này đã thuộc tài khoản khác' });
  const user = await User.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
  res.json({ user });
};

export const changePassword = async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(currentUser(req).id).select('+passwordHash');
  if (!user) throw AppError.notFound();
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw AppError.badRequest('Mật khẩu hiện tại không đúng', { currentPassword: 'Mật khẩu không đúng' });
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ message: 'Đã đổi mật khẩu' });
};
