import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { env } from '../config/env.js';
import { User, type Role } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export interface AuthUser {
  id: string;
  _id: Types.ObjectId;
  role: Role;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface TokenPayload {
  sub: string;
  role: Role;
}

export const signToken = (userId: string, role: Role) =>
  jwt.sign({ sub: userId, role } satisfies TokenPayload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });

const readToken = (req: Request) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
};

const loadUser = async (token: string): Promise<AuthUser> => {
  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw AppError.unauthorized('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    }
    throw AppError.unauthorized('Token không hợp lệ');
  }
  const user = await User.findById(payload.sub).select('name role').lean();
  if (!user) throw AppError.unauthorized('Tài khoản không còn tồn tại');
  return { id: String(user._id), _id: user._id, role: user.role as Role, name: user.name };
};

export const requireAuth = async (req: Request, _res: Response, next: NextFunction) => {
  const token = readToken(req);
  if (!token) throw AppError.unauthorized();
  req.user = await loadUser(token);
  next();
};

export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  const token = readToken(req);
  if (token) {
    try {
      req.user = await loadUser(token);
    } catch {
      req.user = undefined;
    }
  }
  next();
};

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw AppError.unauthorized();
    if (!roles.includes(req.user.role)) {
      throw AppError.forbidden('Vai trò của bạn không được phép gọi API này');
    }
    next();
  };

export const currentUser = (req: Request): AuthUser => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};
