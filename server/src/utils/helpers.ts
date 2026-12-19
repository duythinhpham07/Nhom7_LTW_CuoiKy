import { Types, type PipelineStage } from 'mongoose';
import { AppError } from './AppError.js';

export const toObjectId = (value: unknown, label = 'Mã'): Types.ObjectId => {
  if (typeof value !== 'string' || !Types.ObjectId.isValid(value)) {
    throw AppError.badRequest(`${label} không hợp lệ`);
  }
  return new Types.ObjectId(value);
};

export const joinOne = (from: string, as: string, project: Record<string, unknown>, localField = as): PipelineStage[] => [
  { $lookup: { from, localField, foreignField: '_id', as, pipeline: [{ $project: project }] } },
  { $unwind: '$' + as },
];

export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getPaging = (query: Record<string, unknown>, defaultLimit = 10, maxLimit = 50) => {
  const page = Math.max(1, Number.parseInt(String(query.page ?? '1'), 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(String(query.limit ?? defaultLimit), 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

export const pageResult = <T>(items: T[], total: number, page: number, limit: number) => ({
  items,
  pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
});

export const PERIOD_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export const currentPeriod = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

export const shiftPeriod = (period: string, delta: number) => {
  const [year, month] = period.split('-').map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return currentPeriod(date);
};

export const formatPeriod = (period: string) => {
  const [year, month] = period.split('-');
  return `${month}/${year}`;
};

export const formatVND = (value: number) => `${new Intl.NumberFormat('vi-VN').format(Math.round(value))} đ`;
