import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const ACCESS_COOKIE_NAME = 'fyvora_access';
export const REFRESH_COOKIE_NAME = 'fyvora_refresh';

export function signAccessToken({ id, email, role, tokenVersion = 0 }) {
  return jwt.sign(
    {
      sub: id,
      email,
      role,
      tv: tokenVersion,
      typ: 'access',
    },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    }
  );
}

export function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  });
  if (payload?.typ !== 'access' || !payload?.sub) {
    throw new jwt.JsonWebTokenError('Invalid access token type');
  }
  return payload;
}

export function generateOpaqueRefreshToken() {
  const rawToken = crypto.randomBytes(48).toString('base64url');
  const tokenHash = hashOpaqueToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000
  );
  return { rawToken, tokenHash, expiresAt };
}

export function hashOpaqueToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function generateOtpCode() {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtpCode(email, otp) {
  const key = env.OTP_SECRET
    ? env.OTP_SECRET
    : crypto
        .createHmac('sha256', env.JWT_REFRESH_SECRET)
        .update('fyvora-otp-key-v1')
        .digest();
  return crypto
    .createHmac('sha256', key)
    .update(`${String(email).trim().toLowerCase()}:${String(otp).trim()}`)
    .digest('hex');
}

export function generateResetToken(expiresMinutes = 10) {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashOpaqueToken(rawToken);
  const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);
  return { rawToken, tokenHash, expiresAt };
}

export function timingSafeEqualStrings(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function baseCookieOptions() {
  return {
    httpOnly: true,
    secure: env.IS_PROD || env.COOKIE_SAME_SITE === 'none',
    sameSite: env.COOKIE_SAME_SITE,
    domain: env.COOKIE_DOMAIN,
    path: '/',
  };
}

export function getAccessCookieOptions() {
  return {
    ...baseCookieOptions(),
    maxAge: 15 * 60 * 1000,
  };
}

export function getRefreshCookieOptions() {
  return {
    ...baseCookieOptions(),
    path: `${env.API_PREFIX}/auth`,
    maxAge: env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
  };
}

export function getClearCookieOptions(path = '/') {
  return {
    ...baseCookieOptions(),
    path,
  };
}
