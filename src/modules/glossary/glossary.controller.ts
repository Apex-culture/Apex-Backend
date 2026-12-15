import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendSuccess } from '../../utils/apiResponse';
import { matchesVietnameseQuery } from '../../utils/vietnameseSearch';

export async function listGlossaryTerms(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const villageId =
      typeof req.query.village_id === 'string' ? req.query.village_id : undefined;
    const category =
      typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : '';

    const rows = await prisma.glossaryTerm.findMany({
      where: {
        ...(villageId ? { village_id: villageId } : {}),
        ...(category ? { category } : {}),
      },
      orderBy: { term: 'asc' },
    });

    const filtered = search
      ? rows.filter((t) =>
          matchesVietnameseQuery(search, t.term, t.definition, t.example_context)
        )
      : rows;

    return sendSuccess(res, filtered, 200, { total: filtered.length });
  } catch (err) {
    return next(err);
  }
}
