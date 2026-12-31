import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { env } from './env.js';
import { logger } from './logger.js';
import AppError from '../utils/AppError.js';

const { Pool } = pg;
const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function resolveSslCa() {
  if (env.PG_SSL_CA_CERT) {
    const normalized = env.PG_SSL_CA_CERT.replace(/\\n/g, '\n');
    if (normalized.includes('BEGIN CERTIFICATE')) {
      return normalized;
    }
    const decoded = Buffer.from(env.PG_SSL_CA_CERT, 'base64').toString('utf8');
    if (decoded.includes('BEGIN CERTIFICATE')) {
      return decoded;
    }
    throw new Error(
      'PG_SSL_CA_CERT must be a PEM certificate (raw, \\n-escaped, or base64-encoded).'
    );
  }

  if (env.PG_SSL_CA_PATH) {
    const certPath = path.isAbsolute(env.PG_SSL_CA_PATH)
      ? env.PG_SSL_CA_PATH
      : path.resolve(BACKEND_ROOT, env.PG_SSL_CA_PATH);
    return fs.readFileSync(certPath, 'utf8');
  }

  return undefined;
}

function resolveSslConfig(connectionString) {
  if (env.PG_SSL === 'false') return false;

  const ca = resolveSslCa();
  const tlsOptions = {
    rejectUnauthorized: env.PG_SSL_REJECT_UNAUTHORIZED,
    ...(ca ? { ca } : {}),
  };

  if (env.PG_SSL === 'true') {
    return tlsOptions;
  }

  // auto: enable TLS for non-local hosts (Neon, Supabase, Render, Railway, RDS)
  try {
    const { hostname } = new URL(connectionString);
    const isLocal =
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1';
    if (isLocal) return false;
    return tlsOptions;
  } catch {
    return tlsOptions;
  }
}

function preparePoolConnection(connectionString) {
  try {
    const parsed = new URL(connectionString);
    const hasUrlCert =
      parsed.searchParams.has('sslrootcert') ||
      parsed.searchParams.has('sslcert') ||
      parsed.searchParams.has('sslkey');
    const hasEnvCa = Boolean(env.PG_SSL_CA_CERT || env.PG_SSL_CA_PATH);

    // Strip sslmode/ssl when managing TLS here so pg-connection-string cannot wipe out `ca` / `rejectUnauthorized`.
    if (!hasUrlCert || hasEnvCa) {
      parsed.searchParams.delete('sslmode');
      parsed.searchParams.delete('ssl');
      parsed.searchParams.delete('uselibpqcompat');
      if (hasEnvCa) {
        parsed.searchParams.delete('sslrootcert');
      }
      return {
        connectionString: parsed.toString(),
        ssl: resolveSslConfig(connectionString),
      };
    }

    return { connectionString, ssl: undefined };
  } catch {
    return { connectionString, ssl: resolveSslConfig(connectionString) };
  }
}

function isTransactionPoolerUrl(connectionString) {
  try {
    const parsed = new URL(connectionString);
    return (
      parsed.port === '6543' ||
      parsed.searchParams.get('pgbouncer') === 'true'
    );
  } catch {
    return false;
  }
}

let pool = null;

if (env.DATABASE_URL) {
  const isTxPooler = isTransactionPoolerUrl(env.DATABASE_URL);
  const { connectionString, ssl } = preparePoolConnection(env.DATABASE_URL);
  pool = new Pool({
    connectionString,
    ...(ssl !== undefined ? { ssl } : {}),
    max: env.PG_POOL_MAX,
    min: env.PG_POOL_MIN,
    idleTimeoutMillis: env.PG_IDLE_TIMEOUT_MS,
    connectionTimeoutMillis: env.PG_CONNECTION_TIMEOUT_MS,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
    allowExitOnIdle: false,
    maxUses: 7500,
    query_timeout: env.PG_STATEMENT_TIMEOUT_MS,
    // Transaction poolers (e.g. PgBouncer on port 6543) can reject startup parameters
    ...(isTxPooler ? {} : { statement_timeout: env.PG_STATEMENT_TIMEOUT_MS }),
    application_name: env.APP_NAME,
  });

  pool.on('error', (err) => {
    logger.error({ err }, 'Unexpected error on idle PostgreSQL client');
  });
}

export function getPoolStats() {
  if (!pool) return null;
  return {
    max: env.PG_POOL_MAX,
    min: env.PG_POOL_MIN,
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
  };
}

export function isDatabaseConfigured() {
  return pool !== null;
}

export function getPool() {
  if (!pool) {
    throw new AppError(
      'Our server is temporarily under maintenance. Please try again shortly.',
      503,
      'DB_NOT_CONFIGURED'
    );
  }
  return pool;
}

const TRANSIENT_CONN_ERROR_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'EPIPE', '57P01', '57P02', '57P03']);

function isTransientConnectionDrop(err) {
  if (!err) return false;
  if (TRANSIENT_CONN_ERROR_CODES.has(err.code)) return true;
  const msg = String(err.message || '');
  return (
    msg.includes('Connection terminated unexpectedly') ||
    msg.includes('Connection terminated due to connection timeout') ||
    msg.includes('server closed the connection unexpectedly')
  );
}

/**
 * Always pass user values via the `params` array to enforce parameterized SQL queries.
 * Retries read-only SELECT queries once on transient idle pooler/NAT socket drops.
 */
export async function query(text, params = []) {
  const activePool = getPool();
  if (activePool.waitingCount > 0) {
    logger.warn(
      { totalCount: activePool.totalCount, idleCount: activePool.idleCount, waitingCount: activePool.waitingCount },
      'PostgreSQL connection pool queue pressure detected'
    );
  }
  const start = process.hrtime.bigint();
  const isReadOnlySelect = /^\s*SELECT\b/i.test(String(text || ''));
  let result;
  try {
    result = await activePool.query(text, params);
  } catch (err) {
    if (isReadOnlySelect && isTransientConnectionDrop(err)) {
      logger.warn(
        { code: err?.code, message: err?.message },
        'Transient PostgreSQL socket drop on read query; retrying once'
      );
      result = await activePool.query(text, params);
    } else {
      throw err;
    }
  }
  const durationMs = Number(process.hrtime.bigint() - start) / 1e6;

  if (durationMs > 1000) {
    logger.warn({ durationMs: Math.round(durationMs) }, 'Slow PostgreSQL query detected');
  }
  return result;
}

export async function withTransaction(callback) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      logger.error({ err: rollbackErr }, 'Failed to roll back PostgreSQL transaction');
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function checkDatabaseHealth() {
  if (!pool) {
    return { status: 'not_configured', latencyMs: null };
  }
  const start = process.hrtime.bigint();
  try {
    await pool.query('SELECT 1 AS ok');
    const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
    return {
      status: 'connected',
      latencyMs: Number(latencyMs.toFixed(2)),
      pool: getPoolStats(),
    };
  } catch (err) {
    logger.error({ code: err?.code, message: err?.message }, 'PostgreSQL health check failed');
    return {
      status: 'disconnected',
      latencyMs: null,
      pool: getPoolStats(),
    };
  }
}

export async function closeDatabasePool() {
  if (!pool) return;
  const activePool = pool;
  pool = null;
  await activePool.end();
  logger.info('PostgreSQL connection pool closed');
}
