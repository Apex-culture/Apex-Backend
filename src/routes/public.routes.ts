import { Router } from 'express';
import {
  getPublicArtisanById,
  listPublicArtisans,
} from '../modules/artisans/artisans.controller';
import {
  getLearningPackBySlug,
  listHeritageBadges,
  listLearningPacks,
  listQuizQuestions,
  submitQuiz,
} from '../modules/learning/learning.controller';
import { submitQuizSchema } from '../modules/learning/learning.schema';
import {
  listGlossaryTerms,
  listLibraryMedia,
} from '../modules/library/library.controller';
import { listFaqs } from '../modules/support/support.controller';
import {
  getPublicVillageBySlug,
  getPublicVillageNarration,
  listPublicVillages,
} from '../modules/villages/villages.controller';
import { optionalAuth } from '../shared/middleware/auth.middleware';
import { validateBody } from '../shared/middleware/validate.middleware';

/**
 * 🟢 Role Gateway: PUBLIC / GUEST / YOUTH / TEACHER (/api/v1/*)
 * Khớp 1-1 với Mobile (tabs) và (public) — Mở hoàn toàn, không bắt buộc đăng nhập.
 */
const router = Router();

// Villages
router.get('/villages', listPublicVillages);
router.get('/villages/:slug/narration', getPublicVillageNarration);
router.get('/villages/:slug', getPublicVillageBySlug);

// Artisans (PUBLISHED & consent_verified = true only)
router.get('/artisans', listPublicArtisans);
router.get('/artisans/:id', getPublicArtisanById);

// Library & Glossary
router.get('/glossary', listGlossaryTerms);
router.get('/library', listLibraryMedia);

// Learning Packs, Badges & Quiz
router.get('/learning/packs', listLearningPacks);
router.get('/learning/packs/:villageSlug', getLearningPackBySlug);
router.get('/learning/badges', listHeritageBadges);
router.get('/quizzes', listQuizQuestions);
router.post('/quizzes/:villageId/submit', optionalAuth, validateBody(submitQuizSchema), submitQuiz);

// Support FAQs
router.get('/support/faqs', listFaqs);

export default router;
