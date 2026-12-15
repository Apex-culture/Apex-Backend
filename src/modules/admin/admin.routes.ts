import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';
import { createArtisanSchema, updateArtisanSchema } from '../artisans/artisans.schema';
import {
  moderateContributionSchema,
  toggleConsentSchema,
} from '../contributions/contributions.schema';
import { createGlossarySchema } from '../glossary/glossary.schema';
import { createQuizQuestionSchema } from '../quizzes/quizzes.schema';
import { createVillageSchema, updateVillageSchema } from '../villages/villages.schema';
import {
  adminCreateArtisan,
  adminCreateGlossaryTerm,
  adminCreateQuizQuestion,
  adminCreateVillage,
  adminDeleteGlossaryTerm,
  adminDeleteQuizQuestion,
  adminDeleteVillage,
  adminListArtisans,
  adminListContributions,
  adminListVillages,
  adminModerateContribution,
  adminPublishArtisan,
  adminToggleContributionConsent,
  adminUpdateArtisan,
  adminUpdateVillage,
  getAdminDashboard,
} from './admin.controller';

const router = Router();

// Toàn bộ route /api/v1/admin/* bắt buộc xác thực JWT và quyền admin
router.use(requireAuth, requireRole('admin'));

router.get('/dashboard', getAdminDashboard);

// Villages
router.get('/villages', adminListVillages);
router.post('/villages', validateBody(createVillageSchema), adminCreateVillage);
router.patch('/villages/:id', validateBody(updateVillageSchema), adminUpdateVillage);
router.delete('/villages/:id', adminDeleteVillage);

// Artisans
router.get('/artisans', adminListArtisans);
router.post('/artisans', validateBody(createArtisanSchema), adminCreateArtisan);
router.patch('/artisans/:id', validateBody(updateArtisanSchema), adminUpdateArtisan);
router.post('/artisans/:id/publish', adminPublishArtisan);

// Contributions moderation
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

// Glossary
router.post('/glossary', validateBody(createGlossarySchema), adminCreateGlossaryTerm);
router.delete('/glossary/:id', adminDeleteGlossaryTerm);

// Quizzes
router.post('/quizzes', validateBody(createQuizQuestionSchema), adminCreateQuizQuestion);
router.delete('/quizzes/:id', adminDeleteQuizQuestion);

export default router;
