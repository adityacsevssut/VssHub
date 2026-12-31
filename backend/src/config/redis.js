import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

let redisClient = null;
let lastErrorLoggedAt = 0;

export function isRedisConfigured() {
  return Boolean(env.REDIS_URL);
}

/**
 * Returns a lazy singleton ioredis client when REDIS_URL is configured.
 * Fails open silently if Redis is unreachable so PostgreSQL requests never break.
 */
export function getRedisClient() {
  if (!isRedisConfigured()) return null;
  if (redisClient) return redisClient;

  const client = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: 4000,
    keepAlive: 10000,
    retryStrategy(times) {
      if (times > 8) return 30000;
      return Math.min(times * 500, 5000);
    },
  });

  client.on('ready', () => {
    logger.info('Connected to Redis cache');
  });

  client.on('error', (err) => {
    const now = Date.now();
    // Rate-limit noisy reconnect logs to once per 30s
    if (now - lastErrorLoggedAt > 30000) {
      lastErrorLoggedAt = now;
      logger.warn({ err: err?.message }, 'Redis cache unavailable — falling back to PostgreSQL');
    }
  });

  client.on('close', () => {
    logger.debug('Redis connection closed');
  });

  client.connect().catch(() => {
    // Error handler above handles logging cleanly
  });

  redisClient = client;
  return redisClient;
}

export async function checkRedisHealth() {
  if (!isRedisConfigured()) {
    return { status: 'not_configured', latencyMs: null };
  }
  const client = getRedisClient();
  if (!client || client.status !== 'ready') {
    return { status: 'unavailable', latencyMs: null };
  }
  const start = performance.now();
  try {
    await client.ping();
    return {
      status: 'connected',
      latencyMs: Number((performance.now() - start).toFixed(2)),
    };
  } catch {
    return { status: 'unavailable', latencyMs: null };
  }
}

export async function closeRedisConnection() {
  if (!redisClient) return;
  const active = redisClient;
  redisClient = null;
  try {
    await active.quit();
  } catch {
    active.disconnect();
  }
}
