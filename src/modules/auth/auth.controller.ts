import type { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../shared/utils/apiResponse';
import { authService } from './auth.service';

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.register(req.body);
    if ('error' in result) {
      return sendError(res, 409, 'EMAIL_EXISTS', 'Email này đã được đăng ký.');
    }
    return sendSuccess(res, result, 201);
  } catch (err) {
    return next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body as { email: string; password: string };
    const result = await authService.login(email, password);
    if ('error' in result) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
    }
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) return sendError(res, 401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    const user = await authService.getProfileById(req.user.sub);
    if (!user) return sendError(res, 404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
    return sendSuccess(res, user);
  } catch (err) {
    return next(err);
  }
}
