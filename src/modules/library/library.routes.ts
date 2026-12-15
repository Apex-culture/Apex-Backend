import { Router } from 'express';
import { listLibraryMedia } from './library.controller';

const router = Router();
router.get('/', listLibraryMedia);

export default router;
