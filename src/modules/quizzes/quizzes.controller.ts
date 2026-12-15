import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendError, sendSuccess } from '../../utils/apiResponse';
import { evaluateQuizAnswers } from '../../utils/quizScoring';

export async function listQuizQuestions(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const villageId =
      typeof req.query.village_id === 'string' ? req.query.village_id : undefined;

    const questions = await prisma.quizQuestion.findMany({
      where: villageId ? { village_id: villageId } : undefined,
      orderBy: { created_at: 'asc' },
    });

    return sendSuccess(res, questions, 200, { total: questions.length });
  } catch (err) {
    return next(err);
  }
}

export async function submitQuiz(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const villageId = String(req.params.villageId);
    const { answers } = req.body as { answers: Record<string, number> };

    const questions = await prisma.quizQuestion.findMany({
      where: { village_id: villageId },
      orderBy: { created_at: 'asc' },
    });

    if (questions.length === 0) {
      return sendError(
        res,
        404,
        'QUIZ_NOT_FOUND',
        'Làng nghề này chưa có bộ câu hỏi trắc nghiệm.'
      );
    }

    const badge = await prisma.heritageBadge.findFirst({
      where: { village_id: villageId },
    });

    const summary = evaluateQuizAnswers(villageId, questions, answers, badge?.id);

    // Nếu người dùng đã đăng nhập và đạt >= 80%, tự động mở khóa huy hiệu + cộng điểm
    if (req.user && summary.passed && badge) {
      const existingBadge = await prisma.userBadge.findUnique({
        where: {
          user_id_badge_id: {
            user_id: req.user.sub,
            badge_id: badge.id,
          },
        },
      });

      if (!existingBadge) {
        await prisma.$transaction([
          prisma.userBadge.create({
            data: {
              user_id: req.user.sub,
              badge_id: badge.id,
              village_id: villageId,
              score: summary.score_percent,
            },
          }),
          prisma.user.update({
            where: { id: req.user.sub },
            data: { points: { increment: badge.points } },
          }),
        ]);
      }
    }

    return sendSuccess(res, summary);
  } catch (err) {
    return next(err);
  }
}
