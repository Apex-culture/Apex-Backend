import { Router } from 'express';
import {
  completeLearningPack,
  getAchievements,
  getExplorationHistory,
  getSavedCollection,
  recordVillageVisit,
  toggleSaveMedia,
  toggleSaveVillage,
} from '../modules/explorer/explorer.controller';
import { submitFeedback } from '../modules/support/support.controller';
import { createFeedbackSchema } from '../modules/support/support.schema';
import { requireAuth } from '../shared/middleware/auth.middleware';
import { validateBody } from '../shared/middleware/validate.middleware';

/**
 * 🟡 Role Gateway: EXPLORER (/api/v1/explorer/*)
 * Khớp 1-1 với Mobile (explorer): Bộ sưu tập, Lịch sử, Thành tích, Phản hồi.
 */
const router = Router();

router.use(requireAuth);

router.get('/saved', getSavedCollection);
router.post('/saved/villages/:villageId', toggleSaveVillage);
router.post('/saved/media/:mediaId', toggleSaveMedia);

router.get('/history', getExplorationHistory);
router.post('/history/villages/:villageId', recordVillageVisit);

router.get('/achievements', getAchievements);
router.post('/learning-packs/:packId/complete', completeLearningPack);

router.post('/feedback', validateBody(createFeedbackSchema), submitFeedback);

export default router;
