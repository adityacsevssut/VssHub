import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { checkDatabaseHealth, closeDatabasePool } from './config/db.js';
import { closeRedisConnection, getRedisClient, isRedisConfigured } from './config/redis.js';
import { closeSocketServer, initSocketServer } from './services/socket.service.js';
import {
  startChatImageCleanupScheduler,
  stopChatImageCleanupScheduler,
} from './services/chatCleanup.service.js';

let server = null;
let isShuttingDown = false;

async function startServer() {
  if (env.USED_EPHEMERAL_JWT_SECRETS && !env.IS_PROD) {
    logger.warn(
      'JWT_ACCESS_SECRET / JWT_REFRESH_SECRET are not set in .env — using ephemeral dev secrets for this session.'
    );
  }

  const dbStatus = await checkDatabaseHealth();
  if (dbStatus.status === 'connected') {
    logger.info({ latencyMs: dbStatus.latencyMs }, 'Connected to PostgreSQL');
  } else if (dbStatus.status === 'not_configured') {
    logger.warn(
      'DATABASE_URL is not configured yet. Add it to backend/.env and run `npm run migrate`.'
    );
  } else {
    logger.error('Unable to reach PostgreSQL on startup. Check DATABASE_URL and network access.');
  }

  if (isRedisConfigured()) {
    getRedisClient();
  } else {
    logger.info('REDIS_URL not configured — running without Redis cache (direct PostgreSQL mode).');
  }

  server = http.createServer(app);
  initSocketServer(server);
  if (dbStatus.status === 'connected') {
    startChatImageCleanupScheduler();
  }

  await new Promise((resolve) => {
    server.listen(env.PORT, env.HOST, () => {
      logger.info(
        {
          host: env.HOST,
          port: env.PORT,
          apiPrefix: env.API_PREFIX,
          corsOrigins: env.CORS_ORIGINS,
        },
        `FYVORA backend listening on http://${env.HOST}:${env.PORT}`
      );
      resolve();
    });
  });

  // Protect against slowloris / hung sockets
  server.headersTimeout = 65000;
  server.requestTimeout = 30000;
  server.keepAliveTimeout = 61000;
}

async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  logger.info({ signal }, 'Graceful shutdown initiated');

  const forceTimer = setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
  forceTimer.unref();
  try {
    stopChatImageCleanupScheduler();
    await closeSocketServer();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
      logger.info('HTTP server closed');
    }
    await closeRedisConnection();
    await closeDatabasePool();
    clearTimeout(forceTimer);
    process.exit(exitCode);
  } catch (err) {
    logger.error({ err }, 'Error during graceful shutdown');
    clearTimeout(forceTimer);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
  shutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  shutdown('uncaughtException', 1);
});

startServer().catch((err) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
