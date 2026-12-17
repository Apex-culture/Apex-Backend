import type { NextFunction, Request, Response } from 'express';
import { parsePagination, sendError, sendSuccess } from '../../shared/utils/apiResponse';
import { artisansService } from './artisans.service';

export async function listPublicArtisans(req: Request, res: Response, next: NextFunction) {
  try {
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const result = await artisansService.listPublic({
      villageId: typeof req.query.village_id === 'string' ? req.query.village_id : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      page,
      limit,
    });
    return sendSuccess(res, result.data, 200, result.meta);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicArtisanById(req: Request, res: Response, next: NextFunction) {
  try {
    const artisan = await artisansService.getPublicById(String(req.params.id));
    if (!artisan) {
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

export async function adminListArtisans(_req: Request, res: Response, next: NextFunction) {
  try {
    const items = await artisansService.listAllAdmin();
    return sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    return next(err);
  }
}

export async function adminCreateArtisan(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await artisansService.createAdmin(req.body);
    if (result.blocked) {
      return sendError(
        res,
        422,
        'ETHICAL_GUARDRAIL_BLOCKED',
        'Không thể xuất bản hồ sơ nghệ nhân khi chưa đủ điều kiện đạo đức số hóa.',
        result.reasons
      );
    }
    return sendSuccess(res, result.data, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminUpdateArtisan(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await artisansService.updateAdmin(String(req.params.id), req.body);
    if ('notFound' in result) {
      return sendError(res, 404, 'ARTISAN_NOT_FOUND', 'Không tìm thấy hồ sơ nghệ nhân.');
    }
    if (result.blocked) {
      return sendError(
        res,
        422,
        'ETHICAL_GUARDRAIL_BLOCKED',
        'Không thể xuất bản hồ sơ nghệ nhân khi chưa đủ điều kiện đạo đức số hóa.',
        result.reasons
      );
    }
    return sendSuccess(res, result.data);
  } catch (err) {
    return next(err);
  }
}

export async function adminPublishArtisan(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await artisansService.publishAdmin(String(req.params.id));
    if ('notFound' in result) {
      return sendError(res, 404, 'ARTISAN_NOT_FOUND', 'Không tìm thấy hồ sơ nghệ nhân.');
    }
    if (result.blocked) {
      return sendError(
        res,
        422,
        'ETHICAL_GUARDRAIL_BLOCKED',
        'Chặn xuất bản: hồ sơ chưa đáp ứng điều kiện ghi công và đồng thuận của nghệ nhân.',
        result.reasons
      );
    }
    return sendSuccess(res, result.data);
  } catch (err) {
    return next(err);
  }
}
