import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import adminRoutes from './modules/admin/admin.routes';
import artisanRoutes from './modules/artisans/artisans.routes';
import authRoutes from './modules/auth/auth.routes';
import contributionRoutes from './modules/contributions/contributions.routes';
import glossaryRoutes from './modules/glossary/glossary.routes';
import learningRoutes from './modules/learning/learning.routes';
import libraryRoutes from './modules/library/library.routes';
import quizRoutes from './modules/quizzes/quizzes.routes';
import userRoutes from './modules/users/users.routes';
import villageRoutes from './modules/villages/villages.routes';
import { sendSuccess } from './utils/apiResponse';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Health check
  app.get('/health', (_req, res) => {
    return sendSuccess(res, {
      service: 'apex-backend',
      mission: 'Làng nghề Việt Nam – Kết nối quá khứ, lan tỏa giá trị truyền thống',
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  // Public & Authenticated API v1
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/villages', villageRoutes);
  app.use('/api/v1/artisans', artisanRoutes);
  app.use('/api/v1/glossary', glossaryRoutes);
  app.use('/api/v1/library', libraryRoutes);
  app.use('/api/v1/learning', learningRoutes);
  app.use('/api/v1/quizzes', quizRoutes);
  app.use('/api/v1/contributions', contributionRoutes);
  app.use('/api/v1/users', userRoutes);

  // Admin CMS API v1 (RBAC: admin)
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
