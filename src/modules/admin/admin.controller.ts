import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendError, sendSuccess } from '../../utils/apiResponse';
import {
  canPublishArtisan,
  canPublishContribution,
} from '../../utils/publishGuard';

// ============================================================================
// DASHBOARD OVERVIEW
// ============================================================================

export async function getAdminDashboard(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const [
      totalVillages,
      publishedVillages,
      totalArtisans,
      publishedArtisans,
      pendingContributions,
      totalGlossary,
      totalQuizzes,
    ] = await Promise.all([
      prisma.village.count(),
      prisma.village.count({ where: { status: 'PUBLISHED' } }),
      prisma.artisan.count(),
      prisma.artisan.count({
        where: { status: 'PUBLISHED', consent_verified: true },
      }),
      prisma.contributionSubmission.count({ where: { status: 'PENDING' } }),
      prisma.glossaryTerm.count(),
      prisma.quizQuestion.count(),
    ]);

    return sendSuccess(res, {
      villages: { total: totalVillages, published: publishedVillages },
      artisans: { total: totalArtisans, published: publishedArtisans },
      contributions: { pending: pendingContributions },
      glossary: { total: totalGlossary },
      quizzes: { total: totalQuizzes },
    });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// VILLAGES CMS
// ============================================================================

export async function adminListVillages(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const villages = await prisma.village.findMany({
      include: { craft_steps: { orderBy: { step_order: 'asc' } } },
      orderBy: { created_at: 'desc' },
    });
    return sendSuccess(res, villages, 200, { total: villages.length });
  } catch (err) {
    return next(err);
  }
}

export async function adminCreateVillage(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { craft_steps, ...villageData } = req.body;
    const created = await prisma.village.create({
      data: {
        ...villageData,
        ...(Array.isArray(craft_steps) && craft_steps.length > 0
          ? { craft_steps: { create: craft_steps } }
          : {}),
      },
      include: { craft_steps: { orderBy: { step_order: 'asc' } } },
    });
    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminUpdateVillage(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = String(req.params.id);
    const { craft_steps: _ignored, ...updateData } = req.body;
    const updated = await prisma.village.update({
      where: { id },
      data: updateData,
      include: { craft_steps: { orderBy: { step_order: 'asc' } } },
    });
    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function adminDeleteVillage(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = String(req.params.id);
    await prisma.village.delete({ where: { id } });
    return sendSuccess(res, { deleted: true, id });
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// ARTISANS CMS (Bắt buộc kiểm tra consent_verified trước khi xuất bản)
// ============================================================================

export async function adminListArtisans(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const artisans = await prisma.artisan.findMany({
      orderBy: { created_at: 'desc' },
    });
    return sendSuccess(res, artisans, 200, { total: artisans.length });
  } catch (err) {
    return next(err);
  }
}

export async function adminCreateArtisan(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (req.body.status === 'PUBLISHED') {
      const guard = canPublishArtisan(req.body);
      if (!guard.allowed) {
        return sendError(
          res,
          422,
          'ETHICAL_GUARDRAIL_BLOCKED',
          'Không thể xuất bản hồ sơ nghệ nhân khi chưa đủ điều kiện đạo đức số hóa.',
          guard.reasons
        );
      }
    }

    const created = await prisma.artisan.create({
      data: {
        ...req.body,
        consent_signed_date:
          req.body.status === 'PUBLISHED'
            ? req.body.consent_signed_date || new Date().toISOString().slice(0, 10)
            : req.body.consent_signed_date,
      },
    });
    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminUpdateArtisan(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = String(req.params.id);
    const existing = await prisma.artisan.findUnique({ where: { id } });
    if (!existing) {
      return sendError(res, 404, 'ARTISAN_NOT_FOUND', 'Không tìm thấy hồ sơ nghệ nhân.');
    }

    const merged = { ...existing, ...req.body };
    if (merged.status === 'PUBLISHED') {
      const guard = canPublishArtisan(merged);
      if (!guard.allowed) {
        return sendError(
          res,
          422,
          'ETHICAL_GUARDRAIL_BLOCKED',
          'Không thể xuất bản hồ sơ nghệ nhân khi chưa đủ điều kiện đạo đức số hóa.',
          guard.reasons
        );
      }
    }

    const updated = await prisma.artisan.update({
      where: { id },
      data: req.body,
    });
    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function adminPublishArtisan(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = String(req.params.id);
    const target = await prisma.artisan.findUnique({ where: { id } });
    if (!target) {
      return sendError(res, 404, 'ARTISAN_NOT_FOUND', 'Không tìm thấy hồ sơ nghệ nhân.');
    }

    const guard = canPublishArtisan(target);
    if (!guard.allowed) {
      return sendError(
        res,
        422,
        'ETHICAL_GUARDRAIL_BLOCKED',
        'Chặn xuất bản: hồ sơ chưa đáp ứng điều kiện ghi công và đồng thuận của nghệ nhân.',
        guard.reasons
      );
    }

    const published = await prisma.artisan.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        consent_signed_date:
          target.consent_signed_date || new Date().toISOString().slice(0, 10),
      },
    });
    return sendSuccess(res, published);
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// CONTRIBUTIONS MODERATION CMS
// ============================================================================

export async function adminListContributions(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const items = await prisma.contributionSubmission.findMany({
      where: status
        ? {
            status: status as
              | 'PENDING'
              | 'APPROVED'
              | 'REVISION_REQUESTED'
              | 'REJECTED'
              | 'PUBLISHED',
          }
        : undefined,
      orderBy: { submitted_at: 'desc' },
    });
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
    const id = String(req.params.id);
    const updated = await prisma.contributionSubmission.update({
      where: { id },
      data: { consent_verified: req.body.consent_verified },
    });
    return sendSuccess(res, updated);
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
    const id = String(req.params.id);
    const { status, reviewer_note } = req.body as {
      status: 'PENDING' | 'APPROVED' | 'REVISION_REQUESTED' | 'REJECTED' | 'PUBLISHED';
      reviewer_note?: string;
    };

    const target = await prisma.contributionSubmission.findUnique({ where: { id } });
    if (!target) {
      return sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Không tìm thấy bài đóng góp.');
    }

    if (status === 'PUBLISHED' || status === 'APPROVED') {
      const guard = canPublishContribution(target);
      if (!guard.allowed) {
        return sendError(
          res,
          422,
          'ETHICAL_GUARDRAIL_BLOCKED',
          'Chặn duyệt/xuất bản: tư liệu chưa xác nhận quyền sử dụng hoặc thiếu nguồn ghi công.',
          guard.reasons
        );
      }
    }

    const updated = await prisma.contributionSubmission.update({
      where: { id },
      data: {
        status,
        reviewer_note: reviewer_note ?? target.reviewer_note,
      },
    });
    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

// ============================================================================
// GLOSSARY & QUIZZES CMS
// ============================================================================

export async function adminCreateGlossaryTerm(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const created = await prisma.glossaryTerm.create({ data: req.body });
    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminDeleteGlossaryTerm(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = String(req.params.id);
    await prisma.glossaryTerm.delete({ where: { id } });
    return sendSuccess(res, { deleted: true, id });
  } catch (err) {
    return next(err);
  }
}

export async function adminCreateQuizQuestion(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const created = await prisma.quizQuestion.create({ data: req.body });
    return sendSuccess(res, created, 201);
  } catch (err) {
    return next(err);
  }
}

export async function adminDeleteQuizQuestion(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = String(req.params.id);
    await prisma.quizQuestion.delete({ where: { id } });
    return sendSuccess(res, { deleted: true, id });
  } catch (err) {
    return next(err);
  }
}
