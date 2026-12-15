import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse';
import { supportService } from './support.service';

export function listFaqs(_req: Request, res: Response) {
  const faqs = supportService.getFaqs();
  return sendSuccess(res, faqs, 200, { total: faqs.length });
}

export async function submitFeedback(req: Request, res: Response, next: NextFunction) {
  try {
    const created = await supportService.submitFeedback(req.body, req.user?.sub);
    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminListFeedback(_req: Request, res: Response, next: NextFunction) {
  try {
    const items = await supportService.listAllFeedbackAdmin();
    return sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    return next(err);
  }
}
