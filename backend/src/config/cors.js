import { env } from './env.js';
import AppError from '../utils/AppError.js';

const allowedOrigins = new Set(env.CORS_ORIGINS);

export function isOriginAllowed(origin) {
  if (!origin) return true;
  return allowedOrigins.has(origin.replace(/\/+$/, ''));
}

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser requests (curl, server-to-server health probes) with no Origin header
    if (!origin || isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(new AppError('Origin not permitted by CORS policy', 403, 'CORS_FORBIDDEN'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 600,
};

/**
 * Extra defense against cross-site state-changing requests when cookie auth is active.
 */
export function verifyRequestOrigin(req, _res, next) {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method)) return next();

  const origin = req.headers.origin;
  if (origin && !isOriginAllowed(origin)) {
    return next(
      new AppError('Cross-origin request blocked', 403, 'ORIGIN_FORBIDDEN')
    );
  }
  return next();
}
