import { Router } from 'express';
import { listGlossaryTerms } from './glossary.controller';

const router = Router();
router.get('/', listGlossaryTerms);

export default router;
