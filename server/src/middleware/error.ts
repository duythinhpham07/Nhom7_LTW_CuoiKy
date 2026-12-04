import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const notFound = (req: Request, _res: Response, next: NextFunction) => {
  next(AppError.notFound(`Không có API ${req.method} ${req.originalUrl}`));
};

const INDEX_MESSAGES: Record<string, string> = {
  one_active_contract_per_room: 'Phòng này đã có hợp đồng đang hiệu lực',
  one_active_contract_per_tenant: 'Người thuê này đang có hợp đồng hiệu lực ở phòng khác',
};

const duplicateMessage = (keyValue: Record<string, unknown> = {}, detail = '') => {
  const index = Object.keys(INDEX_MESSAGES).find((name) => detail.includes(name));
  if (index) return INDEX_MESSAGES[index];
  const field = Object.keys(keyValue)[0];
  const labels: Record<string, string> = {
    email: 'Email này đã được sử dụng',
    phone: 'Số điện thoại này đã được sử dụng',
    code: 'Mã này đã tồn tại',
    room: 'Phòng đã có dữ liệu trùng',
  };
  return labels[field] ?? 'Dữ liệu bị trùng';
};

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ message: err.message, errors: err.errors });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Ảnh vượt quá dung lượng cho phép (tối đa 3 MB mỗi ảnh)'
        : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
          ? 'Chỉ được tải lên tối đa 6 ảnh mỗi lần'
          : 'Tải ảnh thất bại';
    res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ message });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([key, value]) => [key, value.message]));
    res.status(400).json({ message: 'Dữ liệu chưa hợp lệ', errors });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: `Giá trị của trường ${err.path} không hợp lệ` });
    return;
  }

  const mongoError = err as { code?: number; keyValue?: Record<string, unknown>; message?: string };
  if (mongoError?.code === 11000) {
    res.status(409).json({ message: duplicateMessage(mongoError.keyValue, mongoError.message) });
    return;
  }

  const syntax = err as { type?: string };
  if (syntax?.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'Body JSON không đúng định dạng' });
    return;
  }

  console.error(err);
  res.status(500).json({ message: 'Lỗi máy chủ, vui lòng thử lại sau' });
};
