import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse';
import { libraryService } from './library.service';

export async function listGlossaryTerms(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await libraryService.listGlossary({
      villageId: typeof req.query.village_id === 'string' ? req.query.village_id : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    });
    return sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    return next(err);
  }
}

export async function listLibraryMedia(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await libraryService.listMedia({
      villageId: typeof req.query.village_id === 'string' ? req.query.village_id : undefined,
      type: typeof req.query.type === 'string' ? req.query.type : undefined,
      topic: typeof req.query.topic === 'string' ? req.query.topic : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    });
    return sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    return next(err);
  }
}

export async function adminCreateGlossaryTerm(req: Request, res: Response, next: NextFunction) {
  try {
    const created = await libraryService.createGlossary(req.body);
    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminDeleteGlossaryTerm(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await libraryService.deleteGlossary(String(req.params.id));
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}
