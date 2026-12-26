import AppError from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ACCESS_COOKIE_NAME, verifyAccessToken } from '../utils/tokens.js';
import UserModel from '../models/user.model.js';

function extractAccessToken(req) {
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken) return bearerToken;
  }

  return null;
}

/**
 * Enforces valid JWT authentication plus live DB check for account status & token_version.
 */
export const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    throw new AppError('Authentication required', 401, 'AUTH_REQUIRED');
  }

  const payload = verifyAccessToken(token);
  const user = await UserModel.findAuthStateById(payload.sub);

  if (!user || !user.is_active) {
    throw new AppError('Account is inactive or no longer exists', 401, 'AUTH_INVALID');
  }

  if (Number(user.token_version) !== Number(payload.tv ?? -1)) {
    throw new AppError('Session has been revoked. Please sign in again.', 401, 'TOKEN_REVOKED');
  }

  // Prevent browsers/proxies from caching user-specific responses across accounts
  res.set('Cache-Control', 'private, no-store');

  req.user = {
    id: user.id,
    email: user.email,
    role: user.role,
    fullName: user.full_name,
  };
  next();
});

/**
 * Attaches req.user when a valid token is present without rejecting anonymous callers.
 */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) return next();

  try {
    const payload = verifyAccessToken(token);
    const user = await UserModel.findAuthStateById(payload.sub);
    if (user && user.is_active && Number(user.token_version) === Number(payload.tv ?? -1)) {
      req.user = {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.full_name,
      };
    }
  } catch {
    // Ignore invalid/expired token for optional auth routes
  }
  return next();
});

/**
 * Role-based authorization guard (use after `authenticate`).
 */
export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'AUTH_REQUIRED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to perform this action',
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}
