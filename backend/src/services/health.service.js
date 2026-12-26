import { checkDatabaseHealth } from '../config/db.js';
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
  const database = await checkDatabaseHealth();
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
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  };
}
