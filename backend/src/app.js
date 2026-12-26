import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import hpp from 'hpp';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import pinoHttp from 'pino-http';

import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { corsOptions, verifyRequestOrigin } from './config/cors.js';
import { requestIdMiddleware } from './middlewares/requestId.middleware.js';
import { globalApiLimiter } from './middlewares/rateLimit.middleware.js';
import { notFoundMiddleware } from './middlewares/notFound.middleware.js';
import { errorMiddleware } from './middlewares/error.middleware.js';
import { getLiveness } from './controllers/health.controller.js';
import apiRoutes from './routes/index.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', env.TRUST_PROXY);

// Correlation ID & structured HTTP access logging (with secret redaction)
app.use(requestIdMiddleware);
app.use(
  pinoHttp({
    logger,
    genReqId: (req) => req.id,
    autoLogging: {
      ignore: (req) => req.url === '/health',
    },
    customLogLevel: (_req, res, err) => {
      if (err || res.statusCode >= 500) return 'error';
      if (res.statusCode >= 400) return 'warn';
      return 'info';
    },
  })
);

// Production HTTP security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    hsts: env.IS_PROD
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    crossOriginResourcePolicy: { policy: 'same-site' },
    referrerPolicy: { policy: 'no-referrer' },
  })
);

// Strict CORS allowlist + origin defense on mutating requests
app.use(cors(corsOptions));
app.use(verifyRequestOrigin);

// Payload parsing caps, cookie parsing, compression & parameter pollution guard
app.use(compression());
app.use(express.json({ limit: env.BODY_LIMIT }));
app.use(express.urlencoded({ extended: false, limit: env.BODY_LIMIT }));
app.use(cookieParser());
app.use(hpp());

// Root status banner + lightweight liveness endpoint outside rate limiter
app.get('/', (_req, res) => {
  res.status(200).send('FYVORA API is running');
});

app.get('/health', getLiveness);

// Rate-limited versioned API routes
app.use('/api', globalApiLimiter);
app.use(env.API_PREFIX, apiRoutes);

// Centralized 404 and safe error handling
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
