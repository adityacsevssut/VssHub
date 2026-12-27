import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const searchCache = new Map();

function readCache(key) {
  const entry = searchCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return entry.value;
}

function writeCache(key, value) {
  if (searchCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey) searchCache.delete(oldestKey);
  }
  searchCache.set(key, {
    value,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function dedupeColleges(items, limit = 10) {
  const seen = new Set();
  const output = [];
  for (const item of items) {
    const name = String(item?.name || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    output.push({
      id: item.id || key,
      name,
      location: String(item.location || '').trim(),
    });
    if (output.length >= limit) break;
  }
  return output;
}

async function fetchScholarDb(queryText) {
  if (!env.SCHOLARDB_API_KEY) {
    return { ok: false, reason: 'not_configured', colleges: [] };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `${env.SCHOLARDB_BASE_URL}/autocomplete?q=${encodeURIComponent(queryText)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${env.SCHOLARDB_API_KEY}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (res.status === 429) {
      logger.warn('ScholarDB API rate limit reached; falling back');
      return { ok: false, reason: 'rate_limited', colleges: [] };
    }

    if (!res.ok) {
      logger.warn({ status: res.status }, 'ScholarDB API returned non-OK status');
      return { ok: false, reason: 'error', colleges: [] };
    }

    const payload = await res.json();
    const rawList = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.results)
        ? payload.results
        : Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload?.institutions)
            ? payload.institutions
            : [];

    const normalized = rawList.map((row) => ({
      id: row.id || row.code || row.slug || row.name,
      name: row.name || row.display_name || row.canonical_name || row.title || '',
      location: [row.city, row.state].filter(Boolean).join(', ') || row.location || '',
    }));

    return { ok: true, reason: null, colleges: dedupeColleges(normalized, 10) };
  } catch (err) {
    logger.warn({ err: err?.message }, 'ScholarDB lookup failed; falling back');
    return { ok: false, reason: 'unreachable', colleges: [] };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchOpenAlex(queryText) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://api.openalex.org/autocomplete/institutions?q=${encodeURIComponent(queryText)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (res.status === 429) {
      return { ok: false, reason: 'rate_limited', colleges: [] };
    }
    if (!res.ok) {
      return { ok: false, reason: 'error', colleges: [] };
    }

    const payload = await res.json();
    const results = Array.isArray(payload?.results) ? payload.results : [];
    // Prioritize Indian institutions first while still returning matches worldwide
    const sorted = [...results].sort((a, b) => {
      const aIndia = /india/i.test(String(a?.hint || '')) ? 0 : 1;
      const bIndia = /india/i.test(String(b?.hint || '')) ? 0 : 1;
      return aIndia - bIndia;
    });

    const normalized = sorted.map((row) => ({
      id: row.id || row.external_id || row.display_name,
      name: row.display_name || '',
      location: row.hint || '',
    }));

    return { ok: true, reason: null, colleges: dedupeColleges(normalized, 10) };
  } catch (err) {
    logger.warn({ err: err?.message }, 'OpenAlex college lookup failed');
    return { ok: false, reason: 'unreachable', colleges: [] };
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchColleges(rawQuery) {
  const queryText = String(rawQuery || '').trim();
  if (queryText.length < 2) {
    return { colleges: [], source: 'manual', limitReached: false };
  }

  const cacheKey = queryText.toLowerCase();
  const cached = readCache(cacheKey);
  if (cached) return cached;

  // 1) Primary: ScholarDB (when API key is configured)
  const scholar = await fetchScholarDb(queryText);
  if (scholar.ok && scholar.colleges.length > 0) {
    const result = {
      colleges: scholar.colleges,
      source: 'scholardb',
      limitReached: false,
    };
    writeCache(cacheKey, result);
    return result;
  }

  // 2) Fallback: OpenAlex Institutions Autocomplete (free, HTTPS, no key required)
  const openAlex = await fetchOpenAlex(queryText);
  if (openAlex.ok) {
    const result = {
      colleges: openAlex.colleges,
      source: 'openalex',
      limitReached: scholar.reason === 'rate_limited',
    };
    writeCache(cacheKey, result);
    return result;
  }

  // 3) Graceful manual fallback (never blocks the user from typing their own college)
  return {
    colleges: [],
    source: 'manual',
    limitReached:
      scholar.reason === 'rate_limited' || openAlex.reason === 'rate_limited',
  };
}
