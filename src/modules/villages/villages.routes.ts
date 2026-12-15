import { Router } from 'express';
import { getPublicVillageBySlug, listPublicVillages } from './villages.controller';

const router = Router();

router.get('/', listPublicVillages);
router.get('/:slug', getPublicVillageBySlug);

export default router;
