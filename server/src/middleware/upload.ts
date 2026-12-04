import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export const UPLOAD_DIR = path.resolve('uploads');

const ALLOWED = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    const ext = ALLOWED.get(file.mimetype) ?? '.jpg';
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

export const uploadImages = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024, files: 6 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      cb(AppError.badRequest(`File "${file.originalname}" không phải ảnh JPG, PNG hoặc WEBP`));
      return;
    }
    cb(null, true);
  },
});
