# FYVORA Backend API

Production-grade **Node.js + Express + PostgreSQL** backend structured with **MVC** architecture and security defaults ready for authentication, role-based authorization, marketplace items, and Razorpay payments.

## Folder Structure

```text
backend/
├── .env.example
├── .gitignore
├── package.json
└── src/
    ├── server.js                      # HTTP bootstrap & graceful shutdown
    ├── app.js                         # Security middleware stack & route mounting
    ├── config/
    │   ├── env.js                     # Zod-validated environment config
    │   ├── db.js                      # PostgreSQL pool, transactions & health check
    │   ├── cors.js                    # Strict allowlist CORS config
    │   └── logger.js                  # Pino structured logger with redaction
    ├── controllers/
    │   └── health.controller.js       # Thin HTTP controllers
    ├── services/
    │   └── health.service.js          # Business logic layer
    ├── models/
    │   ├── index.js                   # Model exports
    │   └── user.model.js              # Parameterized SQL data access for users
    ├── routes/
    │   ├── index.js                   # /api/v1 router aggregator
    │   └── health.routes.js           # Health & readiness endpoints
    ├── middlewares/
    │   ├── auth.middleware.js         # JWT verification & RBAC guards
    │   ├── rateLimit.middleware.js    # Global, auth & write rate limiters
    │   ├── validate.middleware.js     # Zod body/query/params validation
    │   ├── requestId.middleware.js    # Correlation X-Request-Id header
    │   ├── notFound.middleware.js     # 404 JSON response
    │   └── error.middleware.js        # Centralized safe error handler
    ├── utils/
    │   ├── AppError.js                # Operational HTTP error class
    │   ├── asyncHandler.js            # Promise rejection forwarding helper
    │   ├── apiResponse.js             # Consistent JSON envelope
    │   ├── password.js                # bcryptjs hashing & verification
    │   └── tokens.js                  # JWT, SHA-256 opaque tokens & cookies
    └── database/
        ├── migrate.js                 # Transactional SQL migration runner
        └── migrations/
            └── 001_initial_auth_schema.sql
```

## Quick Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in `DATABASE_URL` (your PostgreSQL connection string) and generate unique JWT secrets:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
3. Run database migrations:
   ```bash
   npm run migrate
   ```
4. Verify database connectivity:
   ```bash
   npm run db:check
   ```
5. Start the dev server:
   ```bash
   npm run dev
   ```

## Available Endpoints (Setup Stage)

- `GET /health` — Lightweight liveness probe
- `GET /api/v1/health` — API + PostgreSQL readiness check
- `GET /api/v1` — API service metadata

## Security Baseline Included

- Strict environment validation with **Zod** (`env.js`) — fails fast in production when secrets or DB URL are missing/weak
- **Helmet** security headers (CSP, HSTS in production, disabled `X-Powered-By`, `Referrer-Policy: no-referrer`)
- Strict allowlist **CORS** with credentials and explicit allowed methods/headers
- **Origin verification** middleware ready for cookie-authenticated mutating routes
- **Rate limiting** (`globalApiLimiter`, `authLimiter`, `writeLimiter`)
- **HPP** parameter pollution guard + strict `100kb` JSON/form body limits
- **Structured logging** (`pino` + `pino-http`) with redaction of cookies, auth headers, passwords, and tokens
- **Parameterized PostgreSQL queries** everywhere (SQL injection defense) + statement/connection timeouts + managed SSL support
- **JWT + HttpOnly cookie + refresh-token rotation schema + `token_version` revocation + RBAC (`student`, `freelancer`, `admin`) + bcryptjs password hashing** ready for the Login implementation step
- **Centralized error handler** mapping Zod, JWT, JSON syntax, and PostgreSQL error codes without leaking stack traces in production
