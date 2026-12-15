import type { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../shared/utils/apiResponse';
import { villagesService } from './villages.service';

export async function listPublicVillages(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await villagesService.listPublic({
      region: typeof req.query.region === 'string' ? req.query.region : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      featured:
        req.query.featured === 'true'
          ? true
          : req.query.featured === 'false'
          ? false
          : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    });
    return sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicVillageBySlug(req: Request, res: Response, next: NextFunction) {
  try {
    const village = await villagesService.getPublicBySlug(String(req.params.slug));
    if (!village) {
      return sendError(res, 404, 'VILLAGE_NOT_FOUND', 'Không tìm thấy làng nghề.');
    }
    return sendSuccess(res, village);
  } catch (err) {
    return next(err);
  }
}

export async function adminListVillages(_req: Request, res: Response, next: NextFunction) {
  try {
    const items = await villagesService.listAllAdmin();
    return sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    return next(err);
  }
}

export async function adminCreateVillage(req: Request, res: Response, next: NextFunction) {
  try {
    const created = await villagesService.createAdmin(req.body);
    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminUpdateVillage(req: Request, res: Response, next: NextFunction) {
  try {
    const updated = await villagesService.updateAdmin(String(req.params.id), req.body);
    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function adminDeleteVillage(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await villagesService.deleteAdmin(String(req.params.id));
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}
