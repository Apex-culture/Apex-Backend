import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendError, sendSuccess } from '../../utils/apiResponse';
import { isPubliclyVisibleArtisan } from '../../utils/publishGuard';
import { matchesVietnameseQuery } from '../../utils/vietnameseSearch';

export async function listPublicArtisans(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const villageId =
      typeof req.query.village_id === 'string' ? req.query.village_id : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : '';

    // Ràng buộc craft-heritage-guardrails: CHỈ trả về nghệ nhân PUBLISHED & consent_verified = true
    const rows = await prisma.artisan.findMany({
      where: {
        status: 'PUBLISHED',
        consent_verified: true,
        ...(villageId ? { village_id: villageId } : {}),
      },
      orderBy: { years_of_craft: 'desc' },
    });

    const visible = rows.filter(isPubliclyVisibleArtisan);
    const filtered = search
      ? visible.filter((a) =>
          matchesVietnameseQuery(
            search,
            a.attribution_name,
            a.village_name,
            a.honorific_title,
            a.story_title
          )
        )
      : visible;

    return sendSuccess(res, filtered, 200, { total: filtered.length });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicArtisanById(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = String(req.params.id);
    const artisan = await prisma.artisan.findFirst({
      where: {
        id,
        status: 'PUBLISHED',
        consent_verified: true,
      },
      include: {
        village: {
          select: { id: true, slug: true, name: true, province: true, region: true },
        },
      },
    });

    if (!artisan || !isPubliclyVisibleArtisan(artisan)) {
      return sendError(
        res,
        404,
        'ARTISAN_NOT_FOUND',
        'Không tìm thấy hồ sơ nghệ nhân đã xuất bản.'
      );
    }

    return sendSuccess(res, artisan);
  } catch (err) {
    return next(err);
  }
}
