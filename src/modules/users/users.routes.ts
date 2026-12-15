import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware';
import {
  completeLearningPack,
  toggleSaveMedia,
  toggleSaveVillage,
} from './users.controller';

const router = Router();

router.use(requireAuth);
router.post('/me/saved-villages/:villageId', toggleSaveVillage);
router.post('/me/saved-media/:mediaId', toggleSaveMedia);
router.post('/me/learning-packs/:packId/complete', completeLearningPack);

export default router;
