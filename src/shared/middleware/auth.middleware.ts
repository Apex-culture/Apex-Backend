import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { sendError } from '../utils/apiResponse';

export type JwtRole = 'explorer' | 'teacher' | 'contributor' | 'admin';

export interface AuthPayload {
  sub: string;
  email: string;
  role: JwtRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function signAccessToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return sendError(
      res,
      401,
      'UNAUTHORIZED',
      'Vui lòng đăng nhập để thực hiện thao tác này.'
    );
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    req.user = decoded;
    return next();
  } catch {
    return sendError(
      res,
      401,
      'INVALID_TOKEN',
      'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.'
    );
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (token) {
    try {
      req.user = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    } catch {
      // Ignore invalid token on optional auth routes
    }
  }
  return next();
}

export function requireRole(...roles: JwtRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(
        res,
        401,
        'UNAUTHORIZED',
        'Vui lòng đăng nhập để truy cập.'
      );
    }
    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        'FORBIDDEN',
        'Bạn không có quyền thực hiện thao tác này.'
      );
    }
    return next();
  };
}
