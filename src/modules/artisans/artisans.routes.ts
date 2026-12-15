import { Router } from 'express';
import { getPublicArtisanById, listPublicArtisans } from './artisans.controller';

const router = Router();

router.get('/', listPublicArtisans);
router.get('/:id', getPublicArtisanById);

export default router;
