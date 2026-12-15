import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendError, sendSuccess } from '../../utils/apiResponse';
import { matchesVietnameseQuery } from '../../utils/vietnameseSearch';

export async function listPublicVillages(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    const category =
      typeof req.query.category === 'string' ? req.query.category : undefined;
    const featured =
      req.query.featured === 'true'
        ? true
        : req.query.featured === 'false'
        ? false
        : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : '';

    const rows = await prisma.village.findMany({
      where: {
        status: 'PUBLISHED',
        ...(region ? { region } : {}),
        ...(category ? { category } : {}),
        ...(featured !== undefined ? { featured } : {}),
      },
      include: {
        craft_steps: {
          where: { consent_verified: true },
          orderBy: { step_order: 'asc' },
        },
      },
      orderBy: [{ featured: 'desc' }, { name: 'asc' }],
    });

    const filtered = search
      ? rows.filter((v) =>
          matchesVietnameseQuery(
            search,
            v.name,
            v.province,
            v.district,
            v.region,
            v.category,
            v.short_description
          )
        )
      : rows;

    return sendSuccess(res, filtered, 200, { total: filtered.length });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicVillageBySlug(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const slug = String(req.params.slug);
    const village = await prisma.village.findFirst({
      where: { slug, status: 'PUBLISHED' },
      include: {
        craft_steps: {
          where: { consent_verified: true },
          orderBy: { step_order: 'asc' },
        },
        artisans: {
          where: { status: 'PUBLISHED', consent_verified: true },
          orderBy: { years_of_craft: 'desc' },
        },
        glossary_terms: {
          orderBy: { term: 'asc' },
        },
      },
    });

    if (!village) {
      return sendError(res, 404, 'VILLAGE_NOT_FOUND', 'Không tìm thấy làng nghề.');
    }

    return sendSuccess(res, village);
  } catch (err) {
    return next(err);
  }
}
