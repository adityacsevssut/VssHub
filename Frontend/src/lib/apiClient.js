const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api/v1'
).replace(/\/+$/, '');

const NO_REFRESH_PATHS = new Set([
  '/auth/refresh',
  '/auth/login',
  '/auth/google',
  '/auth/logout',
  '/auth/forgot-password/request-otp',
  '/auth/forgot-password/verify-otp',
  '/auth/forgot-password/reset',
]);

let refreshPromise = null;

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function attemptTokenRefresh() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, skipAuthRefresh = false } = {}
) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const doFetch = async () => {
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    return res;
  };

  let response;
  try {
    response = await doFetch();
  } catch {
    throw new ApiError(
      'Unable to reach FYVORA server. Please check if the backend is running.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
  }

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    !NO_REFRESH_PATHS.has(normalizedPath)
  ) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      response = await doFetch();
    }
  }

  const payload = await parseJsonSafe(response);

  if (!response.ok) {
    const validationMsg = Array.isArray(payload?.error?.details)
      ? payload.error.details[0]?.message
      : null;
    throw new ApiError(
      validationMsg || payload?.message || `Request failed (${response.status})`,
      {
        status: response.status,
        code: payload?.error?.code || 'REQUEST_FAILED',
        details: payload?.error?.details || null,
      }
    );
  }

  return payload;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}
