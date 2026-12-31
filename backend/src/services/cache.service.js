import { env } from '../config/env.js';
import { getRedisClient, isRedisConfigured } from '../config/redis.js';
import { logger } from '../config/logger.js';

export const CACHE_TTL = Object.freeze({
  PRODUCTS_LIST: 120,
  PRODUCT_DETAIL: 300,
  FREELANCERS_LIST: 90,
  FREELANCER_DETAIL: 180,
  REVIEWS: 120,
  FEEDBACK: 120,
  STATS: 60,
});

function buildKey(key) {
  return `${env.REDIS_PREFIX}${key}`;
}

/**
 * Cache-aside helper backed by Redis with graceful fail-open fallback to PostgreSQL.
 * Returns `{ value, status: 'HIT' | 'MISS' | 'BYPASS' }`.
 */
export async function cacheGetOrSet(key, ttlSeconds, fetcher) {
  if (!isRedisConfigured()) {
    const value = await fetcher();
    return { value, status: 'BYPASS' };
  }

  const client = getRedisClient();
  const fullKey = buildKey(key);

  if (client && client.status === 'ready') {
    try {
      const cached = await client.get(fullKey);
      if (cached !== null) {
        return { value: JSON.parse(cached), status: 'HIT' };
      }
    } catch (err) {
      logger.debug({ err: err?.message, key }, 'Redis GET failed — querying DB');
    }
  }

  const value = await fetcher();

  if (client && client.status === 'ready' && value !== undefined && value !== null) {
    try {
      await client.set(fullKey, JSON.stringify(value), 'EX', Math.max(5, Math.floor(ttlSeconds)));
    } catch (err) {
      logger.debug({ err: err?.message, key }, 'Redis SET failed');
    }
  }

  return { value, status: 'MISS' };
}

/**
 * Deletes specific cache keys without throwing if Redis is offline.
 */
export async function cacheDelete(...keys) {
  if (!isRedisConfigured() || keys.length === 0) return;
  const client = getRedisClient();
  if (!client || client.status !== 'ready') return;
  try {
    await client.del(...keys.map(buildKey));
  } catch (err) {
    logger.debug({ err: err?.message, keys }, 'Redis DEL failed');
  }
}

/**
 * Non-blocking SCAN-based prefix invalidation (never uses blocking KEYS *).
 */
export async function cacheInvalidatePrefix(prefix) {
  if (!isRedisConfigured() || !prefix) return;
  const client = getRedisClient();
  if (!client || client.status !== 'ready') return;

  const pattern = `${buildKey(prefix)}*`;
  let cursor = '0';
  try {
    do {
      const [nextCursor, matchedKeys] = await client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100
      );
      cursor = nextCursor;
      if (Array.isArray(matchedKeys) && matchedKeys.length > 0) {
        if (typeof client.unlink === 'function') {
          await client.unlink(...matchedKeys);
        } else {
          await client.del(...matchedKeys);
        }
      }
    } while (cursor !== '0');
  } catch (err) {
    logger.debug({ err: err?.message, prefix }, 'Redis prefix invalidation failed');
  }
}
