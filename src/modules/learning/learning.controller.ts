import type { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../shared/utils/apiResponse';
import { learningService } from './learning.service';

export async function listLearningPacks(_req: Request, res: Response, next: NextFunction) {
  try {
    const packs = await learningService.listPacks();
    return sendSuccess(res, packs, 200, { total: packs.length });
  } catch (err) {
    return next(err);
  }
}

export async function getLearningPackBySlug(req: Request, res: Response, next: NextFunction) {
  try {
    const pack = await learningService.getPackBySlug(String(req.params.villageSlug));
    if (!pack) {
      return sendError(
        res,
        404,
        'LEARNING_PACK_NOT_FOUND',
        'Không tìm thấy bộ thẻ học tập cho làng nghề này.'
      );
    }
    return sendSuccess(res, pack);
  } catch (err) {
    return next(err);
  }
}

export async function listHeritageBadges(_req: Request, res: Response, next: NextFunction) {
  try {
    const badges = await learningService.listBadges();
    return sendSuccess(res, badges, 200, { total: badges.length });
  } catch (err) {
    return next(err);
  }
}

export async function listQuizQuestions(req: Request, res: Response, next: NextFunction) {
  try {
    const villageId =
      typeof req.query.village_id === 'string' ? req.query.village_id : undefined;
    const questions = await learningService.listQuizQuestions(villageId);
    return sendSuccess(res, questions, 200, { total: questions.length });
  } catch (err) {
    return next(err);
  }
}

export async function submitQuiz(req: Request, res: Response, next: NextFunction) {
  try {
    const villageId = String(req.params.villageId);
    const { answers } = req.body as { answers: Record<string, number> };
    const summary = await learningService.submitQuiz(villageId, answers, req.user?.sub);
    if (!summary) {
      return sendError(
        res,
        404,
        'QUIZ_NOT_FOUND',
        'Làng nghề này chưa có bộ câu hỏi trắc nghiệm.'
      );
    }
    return sendSuccess(res, summary);
  } catch (err) {
    return next(err);
  }
}

export async function adminCreateQuizQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    const created = await learningService.createQuizQuestion(req.body);
    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminDeleteQuizQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await learningService.deleteQuizQuestion(String(req.params.id));
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}
