import type { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../shared/utils/apiResponse';
import { explorerService } from './explorer.service';

export async function getSavedCollection(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const data = await explorerService.getSaved(req.user.sub);
    if (!data) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function toggleSaveVillage(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const data = await explorerService.toggleSaveVillage(
      req.user.sub,
      String(req.params.villageId)
    );
    if (!data) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function toggleSaveMedia(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const data = await explorerService.toggleSaveMedia(
      req.user.sub,
      String(req.params.mediaId)
    );
    if (!data) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function getExplorationHistory(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const data = await explorerService.getHistory(req.user.sub);
    if (!data) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function recordVillageVisit(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const data = await explorerService.recordVillageVisit(
      req.user.sub,
      String(req.params.villageId)
    );
    if (!data) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function getAchievements(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const data = await explorerService.getAchievements(req.user.sub);
    if (!data) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function completeLearningPack(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const data = await explorerService.completeLearningPack(
      req.user.sub,
      String(req.params.packId)
    );
    if (!data) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}
