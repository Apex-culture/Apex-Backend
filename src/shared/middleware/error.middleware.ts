import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { sendError } from '../utils/apiResponse';

export function notFoundHandler(_req: Request, res: Response) {
  return sendError(res, 404, 'NOT_FOUND', 'Không tìm thấy endpoint yêu cầu.');
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return sendError(
        res,
        409,
        'CONFLICT',
        'Bản ghi đã tồn tại (trùng khóa duy nhất).',
        err.meta
      );
    }
    if (err.code === 'P2025') {
      return sendError(res, 404, 'NOT_FOUND', 'Không tìm thấy bản ghi yêu cầu.');
    }
    if (err.code === 'P2003') {
      return sendError(
        res,
        400,
        'FOREIGN_KEY_ERROR',
        'Tham chiếu dữ liệu liên kết không tồn tại.'
      );
    }
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  return sendError(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.'
  );
}
