import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse';
import type { UploadSignatureInput } from './upload.schema';
import { uploadService } from './upload.service';

export function createUploadSignature(req: Request, res: Response, next: NextFunction) {
  try {
    const data = uploadService.createSignedUploadParams(req.body as UploadSignatureInput);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}
