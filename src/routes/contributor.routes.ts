import { Router } from 'express';
import {
  createContribution,
  listMyContributions,
} from '../modules/contributions/contributions.controller';
import { createContributionSchema } from '../modules/contributions/contributions.schema';
import { requireAuth } from '../shared/middleware/auth.middleware';
import { validateBody } from '../shared/middleware/validate.middleware';

/**
 * 🟠 Role Gateway: CONTRIBUTOR / NGHỆ NHÂN (/api/v1/contributor/*)
 * Khớp 1-1 với Mobile (contributor): Gửi & theo dõi tư liệu đóng góp cộng đồng.
 */
const router = Router();

router.use(requireAuth);

router.get('/contributions', listMyContributions);
router.post(
  '/contributions',
  validateBody(createContributionSchema),
  createContribution
);

export default router;
