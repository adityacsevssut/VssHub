import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

function mapKnownError(err) {
  // Invalid JSON request body from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return {
      statusCode: 400,
      code: 'INVALID_JSON',
      message: 'Malformed JSON payload',
    };
  }

  // Body too large from express.json() / urlencoded()
  if (err?.type === 'entity.too.large') {
    return {
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request payload exceeds allowed size limit',
    };
  }

  // Zod validation error fallback
  if (err?.name === 'ZodError') {
    return {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: err.issues?.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    };
  }

  // JWT verification failures
  if (err?.name === 'TokenExpiredError') {
    return {
      statusCode: 401,
      code: 'TOKEN_EXPIRED',
      message: 'Session expired. Please sign in again.',
    };
  }
  if (err?.name === 'JsonWebTokenError' || err?.name === 'NotBeforeError') {
    return {
      statusCode: 401,
      code: 'TOKEN_INVALID',
      message: 'Invalid authentication token',
    };
  }

  // PostgreSQL error codes
  if (err?.code === '23505') {
    return {
      statusCode: 409,
      code: 'DUPLICATE_RESOURCE',
      message: 'A record with this value already exists',
    };
  }
  if (err?.code === '23503') {
    return {
      statusCode: 400,
      code: 'INVALID_REFERENCE',
      message: 'Referenced resource does not exist',
    };
  }
  if (err?.code === '22P02') {
    return {
      statusCode: 400,
      code: 'INVALID_INPUT',
      message: 'Invalid input format',
    };
  }

  if (err?.isOperational) {
    return {
      statusCode: err.statusCode || 500,
      code: err.code || 'APP_ERROR',
      message: err.message,
      details: err.details,
    };
  }

  return {
    statusCode: 500,
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong on our side. Please try again shortly.',
  };
}

// eslint-disable-next-line no-unused-vars
export function errorMiddleware(err, req, res, _next) {
  const mapped = mapKnownError(err);

  if (mapped.statusCode >= 500) {
    logger.error(
      {
        err,
        requestId: req.id,
        method: req.method,
        path: req.originalUrl,
      },
      'Unhandled server error'
    );
  } else {
    logger.warn(
      {
        code: mapped.code,
        statusCode: mapped.statusCode,
        requestId: req.id,
        method: req.method,
        path: req.originalUrl,
      },
      mapped.message
    );
  }

  const body = {
    success: false,
    message: mapped.message,
    error: {
      code: mapped.code,
      ...(mapped.details ? { details: mapped.details } : {}),
    },
    requestId: req.id,
  };

  if (!env.IS_PROD && mapped.statusCode >= 500 && err?.stack) {
    body.stack = err.stack;
  }

  return res.status(mapped.statusCode).json(body);
}
