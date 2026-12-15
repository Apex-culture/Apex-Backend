import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse';
import { adminService } from './admin.service';

export async function getAdminDashboard(_req: Request, res: Response, next: NextFunction) {
  try {
    const metrics = await adminService.getDashboardMetrics();
    return sendSuccess(res, metrics);
  } catch (err) {
    return next(err);
  }
}
