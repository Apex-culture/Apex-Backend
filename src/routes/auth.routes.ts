import { Router } from 'express';
import { getMe, login, register } from '../modules/auth/auth.controller';
import { loginSchema, registerSchema } from '../modules/auth/auth.schema';
import { requireAuth } from '../shared/middleware/auth.middleware';
import { validateBody } from '../shared/middleware/validate.middleware';

/**
 * 🔑 Role Gateway: AUTH (/api/v1/auth)
 * Khớp 1-1 với Mobile (auth) và Web Admin /login
 */
const router = Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.get('/me', requireAuth, getMe);

export default router;
