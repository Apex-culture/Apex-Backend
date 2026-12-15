import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import apiV1Routes from './routes';
import {
  errorHandler,
  notFoundHandler,
} from './shared/middleware/error.middleware';
import { sendSuccess } from './shared/utils/apiResponse';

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

  // Mount 5 Role Gateways under /api/v1
  app.use('/api/v1', apiV1Routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
