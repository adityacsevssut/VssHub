import { checkDatabaseHealth } from '../config/db.js';
import { checkRedisHealth } from '../config/redis.js';
import { env } from '../config/env.js';

export function getLivenessStatus() {
  return {
    status: 'ok',
    service: env.APP_NAME,
    environment: env.NODE_ENV,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

export async function getReadinessStatus() {
  const [database, redis] = await Promise.all([
    checkDatabaseHealth(),
    checkRedisHealth(),
  ]);
  const isHealthy =
    database.status === 'connected' ||
    (!env.IS_PROD && database.status === 'not_configured');

  return {
    httpStatus: isHealthy ? 200 : 503,
    payload: {
      status: isHealthy ? 'ready' : 'degraded',
      service: env.APP_NAME,
      environment: env.NODE_ENV,
      database,
      redis,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  };
}
