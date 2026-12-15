import type { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma';
import { signAccessToken } from '../../middleware/auth.middleware';
import { sendError, sendSuccess } from '../../utils/apiResponse';

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function makeHandle(email: string): string {
  const base = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || 'explorer';
  return `@${base}_${Math.floor(1000 + Math.random() * 9000)}`;
}

function serializeUser(user: {
  id: string;
  name: string;
  handle: string;
  email: string;
  role: string;
  avatar_initials: string;
  points: number;
  completed_lessons: unknown;
  saved_village_ids: unknown;
  saved_media_ids: unknown;
  visited_village_ids: unknown;
  badges?: Array<{ badge_id: string }>;
}) {
  return {
    id: user.id,
    name: user.name,
    handle: user.handle,
    email: user.email,
    role: user.role,
    avatar_initials: user.avatar_initials,
    points: user.points,
    completed_lessons: Array.isArray(user.completed_lessons) ? user.completed_lessons : [],
    unlocked_badges: user.badges ? user.badges.map((b) => b.badge_id) : [],
    saved_village_ids: Array.isArray(user.saved_village_ids) ? user.saved_village_ids : [],
    saved_media_ids: Array.isArray(user.saved_media_ids) ? user.saved_media_ids : [],
    visited_village_ids: Array.isArray(user.visited_village_ids) ? user.visited_village_ids : [],
  };
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, password, role } = req.body as {
      name: string;
      email: string;
      password: string;
      role: 'explorer' | 'contributor';
    };

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return sendError(res, 409, 'EMAIL_EXISTS', 'Email này đã được đăng ký.');
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password_hash,
        role,
        handle: makeHandle(email),
        avatar_initials: makeInitials(name),
      },
      include: { badges: { select: { badge_id: true } } },
    });

    const token = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return sendSuccess(res, { token, user: serializeUser(user) }, 201);
  } catch (err) {
    return next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body as { email: string; password: string };

    const user = await prisma.user.findUnique({
      where: { email },
      include: { badges: { select: { badge_id: true } } },
    });

    if (!user) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
    }

    const token = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return sendSuccess(res, { token, user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      include: { badges: { select: { badge_id: true } } },
    });

    if (!user) {
      return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
    }

    return sendSuccess(res, serializeUser(user));
  } catch (err) {
    return next(err);
  }
}
