const PKCE_VERIFIER_KEY = 'fyvora_supabase_pkce_verifier';
const REDIRECT_AFTER_KEY = 'fyvora_supabase_post_auth_redirect';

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
export async function startSupabaseGoogleLogin({ redirectAfter = '/' } = {}) {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) {
    throw new Error(
      'Google Sign-In is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to Frontend/.env.local.'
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
      'Supabase Auth is not configured on the frontend (missing NEXT_PUBLIC_SUPABASE_URL / ANON_KEY).'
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

  const implicitAccessToken = hashParams.get('access_token');
  if (implicitAccessToken) {
    window.sessionStorage.removeItem(PKCE_VERIFIER_KEY);
    window.sessionStorage.removeItem(REDIRECT_AFTER_KEY);
    return { accessToken: implicitAccessToken, redirectAfter };
  }

  const authCode = searchParams.get('code');
  const codeVerifier = window.sessionStorage.getItem(PKCE_VERIFIER_KEY);
  window.sessionStorage.removeItem(PKCE_VERIFIER_KEY);
  window.sessionStorage.removeItem(REDIRECT_AFTER_KEY);

  if (!authCode || !codeVerifier) {
    throw new Error(
      'Google login session expired or was opened in another tab. Please click Login with Google again.'
    );
  }

  const res = await fetch(`${url}/auth/v1/token?grant_type=pkce`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
    body: JSON.stringify({
      auth_code: authCode,
      code_verifier: codeVerifier,
    }),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.access_token) {
    throw new Error(
      payload?.error_description ||
        payload?.msg ||
        'Could not complete Google Sign-In. Please try again.'
    );
  }

  return { accessToken: payload.access_token, redirectAfter };
}
