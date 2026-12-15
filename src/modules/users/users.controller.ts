import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendError, sendSuccess } from '../../utils/apiResponse';

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
}

export async function toggleSaveVillage(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const villageId = String(req.params.villageId);

    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');

    const current = toStringArray(user.saved_village_ids);
    const exists = current.includes(villageId);
    const updatedIds = exists
      ? current.filter((id) => id !== villageId)
      : [...current, villageId];

    await prisma.user.update({
      where: { id: user.id },
      data: { saved_village_ids: updatedIds },
    });

    return sendSuccess(res, {
      saved: !exists,
      saved_village_ids: updatedIds,
    });
  } catch (err) {
    return next(err);
  }
}

export async function toggleSaveMedia(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const mediaId = String(req.params.mediaId);

    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');

    const current = toStringArray(user.saved_media_ids);
    const exists = current.includes(mediaId);
    const updatedIds = exists
      ? current.filter((id) => id !== mediaId)
      : [...current, mediaId];

    await prisma.user.update({
      where: { id: user.id },
      data: { saved_media_ids: updatedIds },
    });

    return sendSuccess(res, {
      saved: !exists,
      saved_media_ids: updatedIds,
    });
  } catch (err) {
    return next(err);
  }
}

export async function completeLearningPack(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const packId = String(req.params.packId);

    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');

    const current = toStringArray(user.completed_lessons);
    if (current.includes(packId)) {
      return sendSuccess(res, {
        already_completed: true,
        points: user.points,
        completed_lessons: current,
      });
    }

    const updatedLessons = [...current, packId];
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        completed_lessons: updatedLessons,
        points: { increment: 20 },
      },
    });

    return sendSuccess(res, {
      already_completed: false,
      points: updatedUser.points,
      completed_lessons: updatedLessons,
    });
  } catch (err) {
    return next(err);
  }
}
