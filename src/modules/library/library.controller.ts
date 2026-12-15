import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendSuccess } from '../../utils/apiResponse';
import { matchesVietnameseQuery } from '../../utils/vietnameseSearch';

export async function listLibraryMedia(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const villageId =
      typeof req.query.village_id === 'string' ? req.query.village_id : undefined;
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    const topic = typeof req.query.topic === 'string' ? req.query.topic : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : '';

    const rows = await prisma.libraryMediaItem.findMany({
      where: {
        ...(villageId ? { village_id: villageId } : {}),
        ...(type ? { type } : {}),
        ...(topic ? { topic } : {}),
      },
      orderBy: { created_at: 'desc' },
    });

    const filtered = search
      ? rows.filter((item) =>
          matchesVietnameseQuery(
            search,
            item.title,
            item.subtitle,
            item.village_name,
            item.attribution_name,
            item.summary
          )
        )
      : rows;

    return sendSuccess(res, filtered, 200, { total: filtered.length });
  } catch (err) {
    return next(err);
  }
}
