import pino from 'pino';
import { env } from './env.js';

const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  'password',
  'passwordHash',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'token',
  'accessToken',
  'refreshToken',
  'secret',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.secret',
  '*.DATABASE_URL',
  '*.BREVO_API_KEY',
  '*.SCHOLARDB_API_KEY',
  '*.SUPABASE_ANON_KEY',
  '*.SUPABASE_SERVICE_ROLE_KEY',
  '*.OTP_SECRET',
  'otp',
  'resetToken',
  'supabaseAccessToken',
  '*.otp',
  '*.resetToken',
  '*.supabaseAccessToken',
];

const loggerOptions = {
  level: env.LOG_LEVEL,
  base: {
    service: env.APP_NAME,
    env: env.NODE_ENV,
  },
  redact: {
    paths: REDACT_PATHS,
    censor: '[REDACTED]',
  },
};

if (env.IS_DEV) {
  loggerOptions.transport = {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  };
}

export const logger = pino(loggerOptions);
