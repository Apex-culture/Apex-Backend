import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendError, sendSuccess } from '../../utils/apiResponse';

export async function listMyContributions(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    }

    const items = await prisma.contributionSubmission.findMany({
      where: { submitted_by_id: req.user.sub },
      orderBy: { submitted_at: 'desc' },
    });

    return sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    return next(err);
  }
}

export async function createContribution(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const village = await prisma.village.findUnique({
      where: { id: req.body.village_id },
      select: { id: true, name: true },
    });

    if (!village) {
      return sendError(
        res,
        404,
        'VILLAGE_NOT_FOUND',
        'Làng nghề được chọn không tồn tại.'
      );
    }

    const created = await prisma.contributionSubmission.create({
      data: {
        ...req.body,
        village_name: req.body.village_name || village.name,
        status: 'PENDING',
        submitted_by_id: req.user?.sub ?? null,
      },
    });

    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}
