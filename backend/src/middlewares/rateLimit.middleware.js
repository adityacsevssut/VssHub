import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createRateLimitHandler(code, message) {
  return (req, res) => {
    res.status(429).json({
      success: false,
      message,
      error: { code },
      requestId: req.id,
    });
  };
}

export const globalApiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.originalUrl.split('?')[0] === `${env.API_PREFIX}/health`,
  handler: createRateLimitHandler(
    'RATE_LIMIT_EXCEEDED',
    'Too many requests. Please slow down and try again shortly.'
  ),
});

/**
 * Stricter limiter ready for /api/v1/auth routes (login, register, refresh, password reset).
 */
export const authLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: createRateLimitHandler(
    'AUTH_RATE_LIMIT_EXCEEDED',
    'Too many authentication attempts. Please wait before trying again.'
  ),
});

/**
 * Tighter limiter for state-changing write endpoints (orders, uploads, requests).
 */
export const writeLimiter = rateLimit({
  windowMs: env.WRITE_RATE_LIMIT_WINDOW_MS,
  max: env.WRITE_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: createRateLimitHandler(
    'WRITE_RATE_LIMIT_EXCEEDED',
    'Too many write requests. Please try again in a moment.'
  ),
});

export const otpRequestLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  max: env.OTP_REQUEST_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: createRateLimitHandler(
    'OTP_RATE_LIMIT_EXCEEDED',
    'Too many OTP requests. Please wait before requesting another code.'
  ),
});

export const otpVerifyLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  max: env.OTP_VERIFY_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: createRateLimitHandler(
    'OTP_VERIFY_RATE_LIMIT_EXCEEDED',
    'Too many verification attempts. Please wait before trying again.'
  ),
});
