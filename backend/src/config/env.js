import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanFromString = (fallback) =>
  z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined || val === '') return fallback;
      return val.toLowerCase() === 'true';
    });

const intFromString = (fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) =>
  z
    .string()
    .optional()
    .transform((val) => (val === undefined || val === '' ? fallback : Number(val)))
    .pipe(z.number().int().min(min).max(max));

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: intFromString(5000, { min: 1, max: 65535 }),
    HOST: z.string().trim().min(1).default('0.0.0.0'),
    APP_NAME: z.string().trim().min(1).default('fyvora-api'),
    API_PREFIX: z
      .string()
      .trim()
      .regex(/^\/[a-zA-Z0-9/_-]*$/, 'API_PREFIX must start with /')
      .default('/api/v1'),
    TRUST_PROXY: intFromString(0, { min: 0, max: 10 }),
    BODY_LIMIT: z.string().trim().min(2).default('100kb'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),

    CORS_ORIGINS: z
      .string()
      .optional()
      .transform((val) =>
        (val && val.trim() ? val : 'http://localhost:3000,http://127.0.0.1:3000')
          .split(',')
          .map((origin) => origin.trim().replace(/\/+$/, ''))
          .filter(Boolean)
      ),
    COOKIE_DOMAIN: z
      .string()
      .optional()
      .transform((val) => (val && val.trim() ? val.trim() : undefined)),
    COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),

    DATABASE_URL: z
      .string()
      .optional()
      .transform((val) => (val && val.trim() ? val.trim() : undefined)),
    PG_SSL: z.enum(['auto', 'true', 'false']).default('auto'),
    PG_SSL_REJECT_UNAUTHORIZED: booleanFromString(true),
    PG_SSL_CA_PATH: z
      .string()
      .optional()
      .transform((val) => (val && val.trim() ? val.trim() : undefined)),
    PG_SSL_CA_CERT: z
      .string()
      .optional()
      .transform((val) => (val && val.trim() ? val.trim() : undefined)),
    PG_POOL_MAX: intFromString(10, { min: 1, max: 100 }),
    PG_POOL_MIN: intFromString(0, { min: 0, max: 50 }),
    PG_IDLE_TIMEOUT_MS: intFromString(30000, { min: 1000 }),
    PG_CONNECTION_TIMEOUT_MS: intFromString(15000, { min: 1000 }),
    PG_STATEMENT_TIMEOUT_MS: intFromString(15000, { min: 1000 }),

    JWT_ACCESS_SECRET: z
      .string()
      .optional()
      .transform((val) => (val && val.trim() ? val.trim() : undefined)),
    JWT_REFRESH_SECRET: z
      .string()
      .optional()
      .transform((val) => (val && val.trim() ? val.trim() : undefined)),
    JWT_ISSUER: z.string().trim().min(1).default('fyvora-api'),
    JWT_AUDIENCE: z.string().trim().min(1).default('fyvora-web'),
    JWT_ACCESS_EXPIRES_IN: z.string().trim().min(2).default('15m'),
    JWT_REFRESH_EXPIRES_IN_DAYS: intFromString(7, { min: 1, max: 90 }),
    BCRYPT_SALT_ROUNDS: intFromString(12, { min: 10, max: 15 }),

    RATE_LIMIT_WINDOW_MS: intFromString(15 * 60 * 1000, { min: 1000 }),
    RATE_LIMIT_MAX: intFromString(150, { min: 1 }),
    AUTH_RATE_LIMIT_WINDOW_MS: intFromString(15 * 60 * 1000, { min: 1000 }),
    AUTH_RATE_LIMIT_MAX: intFromString(10, { min: 1 }),
    WRITE_RATE_LIMIT_WINDOW_MS: intFromString(60 * 1000, { min: 1000 }),
    WRITE_RATE_LIMIT_MAX: intFromString(30, { min: 1 }),
    OTP_REQUEST_RATE_LIMIT_MAX: intFromString(5, { min: 1 }),
    OTP_VERIFY_RATE_LIMIT_MAX: intFromString(10, { min: 1 }),

    // Supabase Auth (Google OAuth verification) & Storage (freelancer avatars)
    SUPABASE_URL: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v.trim().replace(/\/+$/, '') : undefined)),
    SUPABASE_ANON_KEY: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : undefined)),
    SUPABASE_SERVICE_ROLE_KEY: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : undefined)),
    SUPABASE_STORAGE_BUCKET: z.string().trim().min(1).default('freelancer-avatars'),
    SUPABASE_PRIVATE_BUCKET: z.string().trim().min(1).default('fyvora-files'),
    SUPABASE_STUDENT_ID_BUCKET: z.string().trim().min(1).default('student-ids'),

    // Transactional Email OTP (Brevo — 300 free emails/day)
    EMAIL_PROVIDER: z.enum(['brevo']).default('brevo'),
    EMAIL_FROM: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : undefined)),
    EMAIL_FROM_NAME: z.string().trim().min(1).default('FYVORA'),
    BREVO_API_KEY: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : undefined)),

    OTP_SECRET: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : undefined)),
    OTP_EXPIRES_MINUTES: intFromString(10, { min: 3, max: 30 }),
    OTP_RESEND_COOLDOWN_SECONDS: intFromString(60, { min: 15, max: 300 }),

    // Optional ScholarDB API for Indian college/university autocomplete (falls back to OpenAlex / manual input)
    SCHOLARDB_API_KEY: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : undefined)),
    SCHOLARDB_BASE_URL: z
      .string()
      .optional()
      .transform((v) =>
        (v && v.trim() ? v.trim() : 'https://collegedb.dev/api/public/v1').replace(/\/+$/, '')
      ),

    // Optional Redis caching (gracefully falls back to PostgreSQL when unset or unavailable)
    REDIS_URL: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : undefined)),
    REDIS_PREFIX: z.string().trim().min(1).default('fyvora:'),

    RAZORPAY_KEY_ID: z.string().optional().transform((v) => v?.trim() || undefined),
    RAZORPAY_KEY_SECRET: z.string().optional().transform((v) => v?.trim() || undefined),
    RAZORPAY_WEBHOOK_SECRET: z.string().optional().transform((v) => v?.trim() || undefined),

    // Developer Portal access allowlist (comma-separated emails; zero hardcoded emails in code)
    DEVELOPER_EMAIL: z.string().optional().transform((v) => v?.trim() || ''),
    DEVELOPER_EMAILS: z.string().optional().transform((v) => v?.trim() || ''),
  })
  .superRefine((data, ctx) => {
    const isProd = data.NODE_ENV === 'production';

    if (data.DATABASE_URL) {
      if (!/^postgres(ql)?:\/\//i.test(data.DATABASE_URL)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['DATABASE_URL'],
          message: 'DATABASE_URL must start with postgres:// or postgresql://',
        });
      }
    } else if (isProd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['DATABASE_URL'],
        message: 'DATABASE_URL is required in production',
      });
    }

    if (data.PG_POOL_MIN > data.PG_POOL_MAX) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['PG_POOL_MIN'],
        message: 'PG_POOL_MIN cannot exceed PG_POOL_MAX',
      });
    }

    if (data.CORS_ORIGINS.includes('*')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CORS_ORIGINS'],
        message: 'Wildcard "*" is disallowed in CORS_ORIGINS when credentials are enabled',
      });
    }

    if (data.JWT_ACCESS_SECRET && data.JWT_ACCESS_SECRET.length < 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_ACCESS_SECRET'],
        message: 'JWT_ACCESS_SECRET must be at least 32 characters',
      });
    }

    if (data.JWT_REFRESH_SECRET && data.JWT_REFRESH_SECRET.length < 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET must be at least 32 characters',
      });
    }

    if (isProd) {
      if (!data.JWT_ACCESS_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_ACCESS_SECRET'],
          message: 'JWT_ACCESS_SECRET is required in production',
        });
      }
      if (!data.JWT_REFRESH_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_REFRESH_SECRET is required in production',
        });
      }
    }

    if (data.SCHOLARDB_BASE_URL && !/^https?:\/\//i.test(data.SCHOLARDB_BASE_URL)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SCHOLARDB_BASE_URL'],
        message: 'SCHOLARDB_BASE_URL must start with https:// or http://',
      });
    }

    if (data.SUPABASE_URL && !/^https?:\/\//i.test(data.SUPABASE_URL)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SUPABASE_URL'],
        message: 'SUPABASE_URL must start with https:// or http://',
      });
    }

    if (data.EMAIL_FROM && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.EMAIL_FROM)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['EMAIL_FROM'],
        message: 'EMAIL_FROM must be a valid email address',
      });
    }

    if (data.OTP_SECRET && data.OTP_SECRET.length < 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['OTP_SECRET'],
        message: 'OTP_SECRET must be at least 32 characters',
      });
    }

    if (data.REDIS_URL && !/^rediss?:\/\//i.test(data.REDIS_URL)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['REDIS_URL'],
        message: 'REDIS_URL must start with redis:// or rediss://',
      });
    }

    if (
      data.JWT_ACCESS_SECRET &&
      data.JWT_REFRESH_SECRET &&
      data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET must be distinct from JWT_ACCESS_SECRET',
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment configuration:\n${details}`);
}

const rawEnv = parsed.data;
const usedEphemeralJwtSecrets =
  !rawEnv.JWT_ACCESS_SECRET || !rawEnv.JWT_REFRESH_SECRET;

// Ephemeral CSPRNG secrets only in non-production so no weak hardcoded fallback exists
const jwtAccessSecret =
  rawEnv.JWT_ACCESS_SECRET || crypto.randomBytes(48).toString('hex');
const jwtRefreshSecret =
  rawEnv.JWT_REFRESH_SECRET || crypto.randomBytes(48).toString('hex');

const developerEmails = Array.from(
  new Set(
    [rawEnv.DEVELOPER_EMAIL, rawEnv.DEVELOPER_EMAILS]
      .filter(Boolean)
      .join(',')
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  )
);

export const env = Object.freeze({
  ...rawEnv,
  DEVELOPER_EMAILS: developerEmails,
  JWT_ACCESS_SECRET: jwtAccessSecret,
  JWT_REFRESH_SECRET: jwtRefreshSecret,
  USED_EPHEMERAL_JWT_SECRETS: usedEphemeralJwtSecrets,
  IS_PROD: rawEnv.NODE_ENV === 'production',
  IS_DEV: rawEnv.NODE_ENV === 'development',
  IS_TEST: rawEnv.NODE_ENV === 'test',
});
