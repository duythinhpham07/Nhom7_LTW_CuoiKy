import type { Request, Response } from 'express';
import fs from 'node:fs/promises';
import { AppError } from '../utils/AppError.js';

const SIGNATURES = [
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { mime: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46] },
];

const matchesSignature = async (file: Express.Multer.File) => {
  const handle = await fs.open(file.path, 'r');
  try {
    const buffer = Buffer.alloc(12);
    await handle.read(buffer, 0, 12, 0);
    const sig = SIGNATURES.find((s) => s.mime === file.mimetype);
    if (!sig) return false;
    const head = sig.bytes.every((byte, i) => buffer[i] === byte);
    if (file.mimetype === 'image/webp') return head && buffer.toString('ascii', 8, 12) === 'WEBP';
    return head;
  } finally {
    await handle.close();
  }
};

export const uploadFiles = async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (!files.length) throw AppError.badRequest('Chưa chọn ảnh nào');

  const checks = await Promise.all(files.map(matchesSignature));
  const bad = files.filter((_f, i) => !checks[i]);
  if (bad.length) {
    await Promise.all(files.map((f) => fs.unlink(f.path).catch(() => undefined)));
    throw AppError.badRequest(`File "${bad[0].originalname}" không phải ảnh thật, đã từ chối`);
  }

  res.status(201).json({ urls: files.map((f) => `/uploads/${f.filename}`) });
};
