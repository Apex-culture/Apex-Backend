import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendError, sendSuccess } from '../../utils/apiResponse';

export async function listLearningPacks(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const packs = await prisma.learningPack.findMany({
      orderBy: { village_name: 'asc' },
    });
    return sendSuccess(res, packs, 200, { total: packs.length });
  } catch (err) {
    return next(err);
  }
}

export async function getLearningPackBySlug(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const slug = String(req.params.villageSlug);
    const pack = await prisma.learningPack.findFirst({
      where: { village_slug: slug },
    });
    if (!pack) {
      return sendError(
        res,
        404,
        'LEARNING_PACK_NOT_FOUND',
        'Không tìm thấy bộ thẻ học tập cho làng nghề này.'
      );
    }
    return sendSuccess(res, pack);
  } catch (err) {
    return next(err);
  }
}

export async function listHeritageBadges(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const badges = await prisma.heritageBadge.findMany({
      orderBy: { points: 'desc' },
    });
    return sendSuccess(res, badges, 200, { total: badges.length });
  } catch (err) {
    return next(err);
  }
}
