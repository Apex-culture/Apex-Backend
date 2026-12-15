import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma';
import { signAccessToken } from '../../shared/middleware/auth.middleware';

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function makeHandle(email: string): string {
  const base =
    email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() || 'explorer';
  return `@${base}_${Math.floor(1000 + Math.random() * 9000)}`;
}

export function serializeUser(user: {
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

export const authService = {
  async register(input: {
    name: string;
    email: string;
    password: string;
    role: 'explorer' | 'teacher' | 'contributor';
  }) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) return { error: 'EMAIL_EXISTS' as const };

    const password_hash = await bcrypt.hash(input.password, 10);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        password_hash,
        role: input.role,
        handle: makeHandle(input.email),
        avatar_initials: makeInitials(input.name),
      },
      include: { badges: { select: { badge_id: true } } },
    });

    const token = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    return { token, user: serializeUser(user) };
  },

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { badges: { select: { badge_id: true } } },
    });
    if (!user) return { error: 'INVALID_CREDENTIALS' as const };

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return { error: 'INVALID_CREDENTIALS' as const };

    const token = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    return { token, user: serializeUser(user) };
  },

  async getProfileById(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { badges: { select: { badge_id: true } } },
    });
    return user ? serializeUser(user) : null;
  },
};
