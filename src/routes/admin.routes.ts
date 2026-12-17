import { Router } from 'express';
import { getAdminDashboard } from '../modules/admin/admin.controller';
import {
  adminCreateArtisan,
  adminListArtisans,
  adminPublishArtisan,
  adminUpdateArtisan,
} from '../modules/artisans/artisans.controller';
import {
  createArtisanSchema,
  updateArtisanSchema,
} from '../modules/artisans/artisans.schema';
import {
  adminListContributions,
  adminModerateContribution,
  adminToggleContributionConsent,
} from '../modules/contributions/contributions.controller';
import {
  moderateContributionSchema,
  toggleConsentSchema,
} from '../modules/contributions/contributions.schema';
import {
  adminCreateQuizQuestion,
  adminDeleteQuizQuestion,
} from '../modules/learning/learning.controller';
import { createQuizQuestionSchema } from '../modules/learning/learning.schema';
import {
  adminCreateGlossaryTerm,
  adminDeleteGlossaryTerm,
} from '../modules/library/library.controller';
import { createGlossarySchema } from '../modules/library/library.schema';
import { adminListFeedback } from '../modules/support/support.controller';
import { createUploadSignature } from '../modules/upload/upload.controller';
import { uploadSignatureSchema } from '../modules/upload/upload.schema';
import {
  adminCreateVillage,
  adminDeleteVillage,
  adminListVillages,
  adminUpdateVillage,
} from '../modules/villages/villages.controller';
import {
  createVillageSchema,
  updateVillageSchema,
} from '../modules/villages/villages.schema';
import { requireAuth, requireRole } from '../shared/middleware/auth.middleware';
import { validateBody } from '../shared/middleware/validate.middleware';

/**
 * 🔴 Role Gateway: ADMIN CMS (/api/v1/admin/*)
 * Khớp 1-1 với Web Admin CMS (apps/web-admin) — Bắt buộc JWT + role === 'admin'.
 */
const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', getAdminDashboard);

// Villages CMS
router.get('/villages', adminListVillages);
router.post('/villages', validateBody(createVillageSchema), adminCreateVillage);
router.patch('/villages/:id', validateBody(updateVillageSchema), adminUpdateVillage);
router.delete('/villages/:id', adminDeleteVillage);

// Artisans CMS (Assisted CMS + Ethical Publish Guard)
router.get('/artisans', adminListArtisans);
router.post('/artisans', validateBody(createArtisanSchema), adminCreateArtisan);
router.patch('/artisans/:id', validateBody(updateArtisanSchema), adminUpdateArtisan);
router.post('/artisans/:id/publish', adminPublishArtisan);

// Contributions Moderation CMS
router.get('/contributions', adminListContributions);
router.patch(
  '/contributions/:id/consent',
  validateBody(toggleConsentSchema),
  adminToggleContributionConsent
);
router.patch(
  '/contributions/:id/moderate',
  validateBody(moderateContributionSchema),
  adminModerateContribution
);

// Glossary & Quizzes CMS
router.post('/glossary', validateBody(createGlossarySchema), adminCreateGlossaryTerm);
router.delete('/glossary/:id', adminDeleteGlossaryTerm);
router.post('/quizzes', validateBody(createQuizQuestionSchema), adminCreateQuizQuestion);
router.delete('/quizzes/:id', adminDeleteQuizQuestion);

// Support Feedback Inbox
router.get('/feedback', adminListFeedback);

// Cloudinary Signed Upload
router.post('/upload/signature', validateBody(uploadSignatureSchema), createUploadSignature);

export default router;
