const DEFAULT_JWT_SECRET = 'change_this_secret';
const DEFAULT_JWT_REFRESH_SECRET = 'change_this_refresh_secret';

function resolveJwtSecret(
  envValue: string | undefined,
  fallback: string,
  name: string,
  nodeEnv: string,
): string {
  const trimmed = envValue?.trim();
  if (nodeEnv === 'production') {
    if (!trimmed || trimmed === fallback || trimmed.length < 32) {
      throw new Error(
        `${name} must be configured with at least 32 characters in production.`,
      );
    }
    return trimmed;
  }
  return trimmed || fallback;
}

export default () => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  return {
    app: {
      nodeEnv,
      port: parseInt(process.env.PORT || '3000', 10),
      corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    },
    database: {
      url: process.env.DATABASE_URL,
    },
    jwt: {
      secret: resolveJwtSecret(
        process.env.JWT_SECRET,
        DEFAULT_JWT_SECRET,
        'JWT_SECRET',
        nodeEnv,
      ),
      expiresIn: process.env.JWT_EXPIRES_IN || '15m',
      refreshSecret: resolveJwtSecret(
        process.env.JWT_REFRESH_SECRET,
        DEFAULT_JWT_REFRESH_SECRET,
        'JWT_REFRESH_SECRET',
        nodeEnv,
      ),
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    },
    throttle: {
      ttl: parseInt(process.env.THROTTLE_TTL || '60000', 10),
      limit: parseInt(process.env.THROTTLE_LIMIT || '60', 10),
    },
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
      apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
      apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
      folder: process.env.CLOUDINARY_FOLDER?.trim() || 'apex-culture',
    },
  };
};
