import type { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../shared/utils/apiResponse';
import { explorerService } from './explorer.service';

const NOT_FOUND_MESSAGES: Record<string, string> = {
  USER_NOT_FOUND: 'Không tìm thấy người dùng.',
  VILLAGE_NOT_FOUND: 'Không tìm thấy làng nghề đã xuất bản.',
  MEDIA_NOT_FOUND: 'Không tìm thấy tư liệu thư viện.',
  LEARNING_PACK_NOT_FOUND: 'Không tìm thấy bộ thẻ học tập.',
};

function handleExplorerError(res: Response, error: string) {
  const code = error === 'USER_NOT_FOUND' ? 'USER_NOT_FOUND' : 'RESOURCE_NOT_FOUND';
  const message = NOT_FOUND_MESSAGES[error] ?? 'Không tìm thấy tài nguyên yêu cầu.';
  return sendError(res, 404, code, message);
}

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
    if ('error' in data && data.error) return handleExplorerError(res, data.error);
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
    if ('error' in data && data.error) return handleExplorerError(res, data.error);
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
    if ('error' in data && data.error) return handleExplorerError(res, data.error);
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
    if ('error' in data && data.error) return handleExplorerError(res, data.error);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}
