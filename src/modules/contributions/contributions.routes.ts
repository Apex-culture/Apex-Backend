import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware';
import { validateBody } from '../../middleware/validate.middleware';
import { createContribution, listMyContributions } from './contributions.controller';
import { createContributionSchema } from './contributions.schema';

const router = Router();

router.get('/mine', requireAuth, listMyContributions);
router.post('/', requireAuth, validateBody(createContributionSchema), createContribution);

export default router;
