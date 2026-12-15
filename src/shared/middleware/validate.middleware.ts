import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { sendError } from '../utils/apiResponse';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Dữ liệu đầu vào không hợp lệ.',
        parsed.error.flatten().fieldErrors
      );
    }
    req.body = parsed.data;
    return next();
  };
}
