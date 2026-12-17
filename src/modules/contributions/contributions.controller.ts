import type { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../shared/utils/apiResponse';
import { contributionsService } from './contributions.service';

export async function listMyContributions(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const items = await contributionsService.listByUser(req.user.sub);
    return sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    return next(err);
  }
}

export async function createContribution(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await contributionsService.create(req.body, req.user?.sub ?? null);
    if (result.villageNotFound) {
      return sendError(res, 404, 'VILLAGE_NOT_FOUND', 'Làng nghề được chọn không tồn tại.');
    }
    return sendSuccess(res, result.data, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminListContributions(req: Request, res: Response, next: NextFunction) {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const items = await contributionsService.listAllAdmin(status);
    return sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    return next(err);
  }
}

export async function adminToggleContributionConsent(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await contributionsService.toggleConsentAdmin(
      String(req.params.id),
      req.body.consent_verified
    );
    if (result.notFound) {
      return sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Không tìm thấy bài đóng góp.');
    }
    return sendSuccess(res, result.data);
  } catch (err) {
    return next(err);
  }
}

export async function adminModerateContribution(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await contributionsService.moderateAdmin(
      String(req.params.id),
      req.body.status,
      req.body.reviewer_note
    );
    if ('notFound' in result) {
      return sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Không tìm thấy bài đóng góp.');
    }
    if (result.blocked) {
      return sendError(
        res,
        422,
        'ETHICAL_GUARDRAIL_BLOCKED',
        'Chặn duyệt/xuất bản: tư liệu chưa xác nhận quyền sử dụng hoặc thiếu nguồn ghi công.',
        result.reasons
      );
    }
    return sendSuccess(res, result.data);
  } catch (err) {
    return next(err);
  }
}
