import { Router } from 'express';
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
apiV1.use('/', publicRoutes);

export default apiV1;
