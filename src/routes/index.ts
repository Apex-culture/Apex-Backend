import { Router } from 'express';
import { createUploadSignature } from '../modules/upload/upload.controller';
import { uploadSignatureSchema } from '../modules/upload/upload.schema';
import { requireAuth, requireRole } from '../shared/middleware/auth.middleware';
import { validateBody } from '../shared/middleware/validate.middleware';
import adminRoutes from './admin.routes';
import authRoutes from './auth.routes';
import contributorRoutes from './contributor.routes';
import explorerRoutes from './explorer.routes';
import publicRoutes from './public.routes';

const apiV1 = Router();

// 5 Role Gateways khớp 1-1 với Apex-Frontend (apps/mobile + apps/web-admin)
apiV1.use('/auth', authRoutes);
apiV1.use('/explorer', explorerRoutes);
apiV1.use('/contributor', contributorRoutes);
apiV1.use('/admin', adminRoutes);
apiV1.post(
  '/upload/signature',
  requireAuth,
  requireRole('contributor', 'admin'),
  validateBody(uploadSignatureSchema),
  createUploadSignature
);
apiV1.use('/', publicRoutes);

export default apiV1;
