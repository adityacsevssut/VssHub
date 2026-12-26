import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import AppError from '../utils/AppError.js';

/**
 * Verifies a Supabase Auth access token directly against Supabase Auth API
 * so asymmetric keys, key rotation, and revoked sessions are always respected.
 */
export async function verifySupabaseGoogleToken(accessToken) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    logger.warn('Supabase Auth is missing SUPABASE_URL or SUPABASE_ANON_KEY');
    throw new AppError(
      'Google Sign-In is temporarily under maintenance. Please try again shortly.',
      503,
      'GOOGLE_AUTH_NOT_CONFIGURED'
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let response;
  try {
    response = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        apikey: env.SUPABASE_ANON_KEY,
      },
      signal: controller.signal,
    });
  } catch (err) {
    logger.error({ err: err?.message }, 'Supabase Auth verification request failed');
    throw new AppError(
      'Unable to verify Google login right now. Please try again.',
      502,
      'SUPABASE_AUTH_UNREACHABLE'
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new AppError(
      'Invalid or expired Google login session. Please try again.',
      401,
      'INVALID_GOOGLE_TOKEN'
    );
  }

  const supaUser = await response.json();
  const identities = Array.isArray(supaUser?.identities) ? supaUser.identities : [];
  const hasGoogleIdentity =
    supaUser?.app_metadata?.provider === 'google' ||
    (Array.isArray(supaUser?.app_metadata?.providers) &&
      supaUser.app_metadata.providers.includes('google')) ||
    identities.some((ident) => ident?.provider === 'google');

  if (!hasGoogleIdentity) {
    throw new AppError(
      'Only Google Sign-In is accepted on this endpoint.',
      403,
      'GOOGLE_PROVIDER_REQUIRED'
    );
  }

  const email = String(supaUser?.email || '').trim().toLowerCase();
  if (!supaUser?.id || !email) {
    throw new AppError(
      'Google account did not return a verified email address.',
      400,
      'GOOGLE_EMAIL_MISSING'
    );
  }

  if (!supaUser?.email_confirmed_at) {
    throw new AppError(
      'Your Google email must be verified before signing in.',
      403,
      'EMAIL_NOT_VERIFIED'
    );
  }

  const metadata = supaUser?.user_metadata || {};
  const fullName = String(
    metadata.full_name || metadata.name || email.split('@')[0].replace(/[._-]+/g, ' ')
  ).trim();
  const avatarUrl = metadata.avatar_url || metadata.picture || null;

  return {
    supabaseUserId: supaUser.id,
    email,
    fullName,
    avatarUrl: typeof avatarUrl === 'string' && avatarUrl.startsWith('https://') ? avatarUrl : null,
  };
}
