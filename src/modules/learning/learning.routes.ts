import { Router } from 'express';
import {
  getLearningPackBySlug,
  listHeritageBadges,
  listLearningPacks,
} from './learning.controller';

const router = Router();

router.get('/packs', listLearningPacks);
router.get('/packs/:villageSlug', getLearningPackBySlug);
router.get('/badges', listHeritageBadges);

export default router;
