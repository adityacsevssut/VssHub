const PKCE_VERIFIER_KEY = 'fyvora_supabase_pkce_verifier';
const REDIRECT_AFTER_KEY = 'fyvora_supabase_post_auth_redirect';
const ACCOUNT_TYPE_KEY = 'fyvora_supabase_account_type';

function getSupabaseConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  return { url, anonKey };
}

export function isSupabaseAuthConfigured() {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey);
}

function toBase64Url(bytes) {
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function createCodeChallenge(verifier) {
  const encoded = new TextEncoder().encode(verifier);
  const digest = await window.crypto.subtle.digest('SHA-256', encoded);
  return toBase64Url(new Uint8Array(digest));
}

function sanitizeRedirectPath(target) {
  if (
    typeof target === 'string' &&
    target.startsWith('/') &&
    !target.startsWith('//') &&
    !target.startsWith('/login') &&
    !target.startsWith('/auth/callback')
  ) {
    return target;
  }
  return '/';
}

/**
 * Initiates Supabase Google OAuth 2.0 PKCE flow without requiring an extra SDK package.
 */
export async function startSupabaseGoogleLogin({
  redirectAfter = '/',
  accountType = null,
} = {}) {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) {
    throw new Error(
      'Sign-in is temporarily under maintenance. Please try again in a few minutes.'
    );
  }

  const verifierBytes = new Uint8Array(48);
  window.crypto.getRandomValues(verifierBytes);
  const codeVerifier = toBase64Url(verifierBytes);
  const codeChallenge = await createCodeChallenge(codeVerifier);

  window.sessionStorage.setItem(PKCE_VERIFIER_KEY, codeVerifier);
  window.sessionStorage.setItem(
    REDIRECT_AFTER_KEY,
    sanitizeRedirectPath(redirectAfter)
  );
  if (accountType === 'student' || accountType === 'user') {
    window.sessionStorage.setItem(ACCOUNT_TYPE_KEY, accountType);
  } else {
    window.sessionStorage.removeItem(ACCOUNT_TYPE_KEY);
  }

  const callbackUrl = `${window.location.origin}/auth/callback`;
  const params = new URLSearchParams({
    provider: 'google',
    redirect_to: callbackUrl,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  window.location.assign(`${url}/auth/v1/authorize?${params.toString()}`);
}

/**
 * Completes Supabase Google OAuth callback (supports PKCE ?code= and implicit #access_token= fallback).
 */
export async function completeSupabaseGoogleCallback() {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) {
    throw new Error(
      'Sign-in is temporarily under maintenance. Please try again shortly.'
    );
  }

  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash ? window.location.hash.slice(1) : '';
  const hashParams = new URLSearchParams(hashRaw);

  const errorMessage =
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    searchParams.get('error') ||
    hashParams.get('error');

  if (errorMessage) {
    window.sessionStorage.removeItem(PKCE_VERIFIER_KEY);
    throw new Error(decodeURIComponent(errorMessage.replace(/\+/g, ' ')));
  }

  const redirectAfter = sanitizeRedirectPath(
    window.sessionStorage.getItem(REDIRECT_AFTER_KEY) || '/'
  );
  const rawType = window.sessionStorage.getItem(ACCOUNT_TYPE_KEY);
  const accountType = rawType === 'student' || rawType === 'user' ? rawType : null;

  const implicitAccessToken = hashParams.get('access_token');
  if (implicitAccessToken) {
    window.sessionStorage.removeItem(PKCE_VERIFIER_KEY);
    window.sessionStorage.removeItem(REDIRECT_AFTER_KEY);
    window.sessionStorage.removeItem(ACCOUNT_TYPE_KEY);
    return { accessToken: implicitAccessToken, redirectAfter, accountType };
  }

  const authCode = searchParams.get('code');
  const codeVerifier = window.sessionStorage.getItem(PKCE_VERIFIER_KEY);
  window.sessionStorage.removeItem(PKCE_VERIFIER_KEY);
  window.sessionStorage.removeItem(REDIRECT_AFTER_KEY);
  window.sessionStorage.removeItem(ACCOUNT_TYPE_KEY);

  if (!authCode || !codeVerifier) {
    throw new Error(
      'Your sign-in session expired. Please click Login with Google to try again.'
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let res;
  try {
    res = await fetch(`${url}/auth/v1/token?grant_type=pkce`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
      },
      body: JSON.stringify({
        auth_code: authCode,
        code_verifier: codeVerifier,
      }),
      signal: controller.signal,
    });
  } catch {
    throw new Error(
      'Sign-in took too long to respond. Please try again in a moment.'
    );
  } finally {
    clearTimeout(timeout);
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.access_token) {
    throw new Error(
      'We could not complete Google Sign-In right now. Please try again in a moment.'
    );
  }

  return { accessToken: payload.access_token, redirectAfter, accountType };
}
