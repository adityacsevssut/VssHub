cd# FYVORA — Campus Freelancing & Digital Storefront

FYVORA is a full-stack platform built for university students to buy ready-made digital resources (resumes, PPT kits, graphic design templates, DSA/coding sheets, personal portfolios) and hire verified campus freelancers across Graphic Design, Website Design, Video Editing, and Custom AI Models.

- **Frontend (Vercel)**: `https://fyvora-three.vercel.app` (Next.js 14 App Router, React 18, Tailwind CSS)
- **Backend API (Railway)**: `https://fyvorabackend-production.up.railway.app` (`/api/v1`)
- **Database / Auth / Storage**: Supabase PostgreSQL (Transaction Pooler `:6543` + strict TLS), Supabase Auth (Google OAuth PKCE), Supabase Storage (`freelancer-avatars` public bucket)
- **Transactional Email**: Brevo REST API (Forgot Password 6-digit OTP)

---

## Architecture Overview

```text
VssHub/
├── Frontend/                  # Next.js 14 App Router (deployed on Vercel)
│   ├── public/                # Hero HD videos, category covers, brand assets
│   └── src/
│       ├── app/               # Routes: /, /login, /auth/callback, /account,
│       │                      # /wishlist, /my-product, /my-projects,
│       │                      # /freelancers/[id], /freelancers-chat,
│       │                      # /store/[id], /custom-template/[id], /about
│       ├── components/        # Classic minimal UI views, cards, layout, modals
│       ├── context/           # FyvoraContext (global auth, cart, wishlist, projects)
│       ├── data/              # Static category metadata, branches/years, FAQs
│       ├── lib/               # apiClient (HttpOnly cookie refresh), supabaseAuth PKCE
│       └── utils/             # HD image compression, ZIP builder, freelancer helpers
└── backend/                   # Express MVC REST API (deployed on Railway)
    ├── certs/prod-ca-2021.crt # Public Supabase root CA certificate
    └── src/
        ├── config/            # env validation, PostgreSQL TLS pool, CORS, Pino logger
        ├── controllers/       # Route handlers (auth, users, colleges, freelancers, feedback)
        ├── database/          # Migration runner + SQL migrations (001–008)
        ├── middlewares/       # Auth/RBAC, rate limiters, Zod validate, error handler
        ├── models/            # Parameterized SQL repositories
        ├── routes/            # Versioned /api/v1 routers
        ├── services/          # Brevo email OTP, Supabase Storage upload/delete
        └── validators/        # Zod request schemas
```

---

## Current Progress (Completed as of 2026-12-27)

### Phase 0 — Core Infrastructure & Security
- [x] Production Express MVC backend with Helmet CSP/HSTS, HPP, CORS allowlist, origin defense, Pino redaction, request IDs, compression, centralized 404/error handler
- [x] Strict TLS PostgreSQL pool with Supabase Transaction Pooler (`prod-ca-2021.crt` + `PG_SSL_CA_CERT` base64 support)
- [x] Rate limiting (`global`, `auth`, `write`, `otpRequest`, `otpVerify`)
- [x] Frontend & Backend live deployment on Vercel and Railway
- [x] Custom 404/error pages and toast-only friendly error UX

### Phase 1 — Authentication, Profile & Wishlist
- [x] Google-first Supabase Auth (`POST /api/v1/auth/google`, PKCE `S256`, no Sign Up endpoint)
- [x] Email + Password login (`bcryptjs` cost 12, lockout after 5 failed attempts)
- [x] Optional post-login Set Password modal (`POST /api/v1/auth/set-password`)
- [x] Forgot Password 6-digit HMAC-SHA256 OTP flow via Brevo (`request-otp`, `verify-otp`, `reset`)
- [x] Rotating HttpOnly refresh cookies with replay detection (`family_id`), `logout`, `logout-all`, `GET /auth/me`
- [x] Dynamic Student Info form (`Stream`, `College` autocomplete via ScholarDB → OpenAlex fallback, 20 B.Tech & 24 M.Tech branches, academic years + `Other` custom inputs) saved in PostgreSQL (`PATCH /api/v1/users/me`)
- [x] Dedicated `/wishlist` page backed by PostgreSQL `user_wishlists`
- [x] Strict cross-user state isolation and login requirement before wishlist, cart, download, or messaging actions

### Phase 3 — Freelancers, Storage, Ratings, Feedback & Dedicated Details Page
- [x] `freelancer_profiles` (fixed `On Campus` status, server-derived categories, `rating` starting at `5.0`)
- [x] HD portrait (`960×1200`, `<=200 KB` WebP) and 16:10 thumbnail (`1280×800`, `<=240 KB` WebP) uploads to Supabase Storage with magic-byte validation and `512kb` scoped JSON limit
- [x] Live gig card redesign on Custom Services + Live Card Preview in Freelancer Settings
- [x] **No ranking feature** (completely removed from frontend & backend; star ratings and completed counts retained)
- [x] **5.0-baseline average rating formula**: `ROUND(((5.0 + COALESCE(SUM(rating), 0)) / (1 + COUNT(*)))::numeric, 1)`
- [x] Dedicated `/freelancers/[id]` page backed by `GET /api/v1/freelancers/:freelancerId` (popup modal deleted)
- [x] Chat rating strip directly below `Download ZIP`, plus `Delete Chat with Freelancer` (after ZIP download) preserving deliverables inside the new **`/my-projects`** page (linked right below `My Product`)
- [x] Footer classic **Student Feedback** form (`POST /api/v1/feedback`, `GET /api/v1/feedback`) wired into **Verified Student Feedback** with rounded initial-only avatars (no photos)
- [x] Replaced 1-on-1 mentorship with **Design Your Own AI Model** everywhere (including new sculptural cover image)
- [x] Smooth GPU-composited `InteractiveMarquee` sliders + purged all dummy/test data from codebase & live Supabase DB
- [x] Upgraded mobile hero video (`hero-mobile-v8.mp4`, 12s loop, sunlit studio scenes 3 & 4, single-column phone-safe layout, optical cross-dissolve transitions)

### Database Migrations Applied Live (`001`–`008`)
1. `001_initial_auth_schema.sql` — `users`, `refresh_tokens`, `set_updated_at()`
2. `002_auth_google_and_otp.sql` — Google auth columns, `password_reset_otps`
3. `003_user_wishlists.sql` — `user_wishlists`
4. `004_add_user_stream.sql` — `users.stream`
5. `005_freelancer_profiles.sql` — `freelancer_profiles`
6. `006_freelancer_thumbnail.sql` — `thumbnail_url`, `thumbnail_storage_path`
7. `007_freelancer_ratings.sql` — `freelancer_ratings`
8. `008_student_feedbacks.sql` — `student_feedbacks`

---

## Remaining / Incomplete Phases

### 1. Production Security & Config Fixes (Priority: High)
- [ ] **Rotate previously shared secrets**: change Supabase DB password + regenerate `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in Railway (and local `.env`)
- [ ] **Brevo OTP key verification**: confirm Railway uses a **v3 API key (`xkeysib-...`)** (not SMTP key) with Authorised IPs disabled, and test real Forgot Password email delivery end-to-end
- [ ] Review cold-start `PG_CONNECTION_TIMEOUT_MS` default in `backend/src/config/env.js` (currently `5000ms`; consider `15000ms` for cloud latency)

### 2. Phase 2 — Store Products Catalog & Admin CRUD (Incomplete)
- [ ] PostgreSQL schema & migration (`009_products_catalog.sql`): `products`, `product_assets`, `categories`
- [ ] Public endpoints: `GET /api/v1/products`, `GET /api/v1/products/:id`, filtering/search/pagination
- [ ] Protected Admin CRUD endpoints (`requireRole('admin')`) + Supabase Storage upload for product preview images and deliverable ZIPs
- [ ] Connect `Frontend/src/data/products.js` (currently empty `[]`), category pages, `ProductDetailsView`, `LiveSearchBar`, and `My Product` downloads to real PostgreSQL records
- [ ] Move free downloads to signed Supabase Storage download URLs

### 3. Phase 4 — Razorpay Orders, Payments & Webhooks (Incomplete)
- [ ] Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` on Railway
- [ ] Migration (`010_orders_payments.sql`): `orders`, `order_items`, `payments`, `promo_codes` (`FYVORA10` validated server-side!)
- [ ] Endpoints: create order (server-computed pricing — never trust client totals), HMAC signature verification, raw-body webhook handler (idempotent)
- [ ] Connect `ShoppingBagDrawer` checkout & `FinalCheckoutCard` advance/final project payments to live Razorpay test/live modal
- [ ] Grant `My Product` access strictly from verified paid orders in PostgreSQL

### 4. Phase 5 — Backend Project Requests, Chat, Milestones & `My Projects` (Incomplete)
- [ ] Currently `freelancerRequests` and `myProjectsByUser` live in browser `localStorage` per user email (so student & freelancer on **separate devices** do not sync yet!)
- [ ] Migration (`011_project_requests.sql`): `project_requests`, `project_deliverables`, `student_hidden_chats`
- [ ] REST endpoints for creating requests, freelancer accept/quote/phases/advance toggle, milestone completion, signed deliverable ZIP upload to private Supabase bucket, download tracking, and student soft-delete chat (`My Projects` reads straight from PostgreSQL!)
- [ ] **Tighten `POST /api/v1/freelancers/:freelancerId/ratings`**: verify server-side that `project_requests.final_paid = TRUE` AND `student_user_id = req.user.id` (instead of trusting client `projectCompleted: true`)

### 5. Phase 6 — Final QA, Admin Dashboard & Launch Polish (Incomplete)
- [ ] Admin panel (`/admin`) for managing products, reviewing student feedback, moderating freelancers, and viewing orders
- [ ] Automated smoke/integration test suite + CI syntax check
- [ ] Lighthouse mobile/desktop performance & SEO pass (`sitemap.xml`, `robots.txt`, OpenGraph metadata)

---

## Action Planner (Starting Tomorrow: 2026-12-28)

| Day | Focus Area | Concrete Deliverables |
| --- | --- | --- |
| **Day 1 (Dec 28)** | **Security & Phase 2 DB/API** | Rotate DB password & JWT secrets on Supabase/Railway; fix & verify Brevo `xkeysib-...` OTP email; bump `PG_CONNECTION_TIMEOUT_MS` default; create `009_products_catalog.sql`, product models, validators, public `GET` + admin CRUD endpoints. |
| **Day 2 (Dec 29)** | **Phase 2 Frontend Integration** | Wire Store category pages, `ProductDetailsView`, `LiveSearchBar`, and free resource downloads to `GET /api/v1/products`; add Supabase Storage bucket for product ZIPs & previews; upload initial real FYVORA store items. |
| **Day 3 (Dec 30)** | **Phase 4 Razorpay Integration** | Add `010_orders_payments.sql`; implement server-side order creation (`FYVORA10` validation), signature verification, and webhook handler; connect `ShoppingBagDrawer` & `My Product` to real verified DB orders. |
| **Day 4 (Dec 31)** | **Phase 5 Project Requests & `My Projects`** | Add `011_project_requests.sql`; move project requests, quotes, milestones, advance/final payment hooks, custom ZIP delivery, delete-chat soft flag, and `My Projects` into PostgreSQL; enforce server-side `final_paid` ownership inside `POST /freelancers/:id/ratings`. |
| **Day 5 (Jan 1)** | **Phase 6 QA & Launch Readiness** | Build minimal `/admin` console for product/order/feedback management; test full end-to-end flows across 2 real accounts (Student ↔ Freelancer on separate devices); verify mobile responsiveness, SEO tags, and deploy final release. |

---

## Local Development Setup

### Backend (`backend/`)
```bash
cd backend
npm install
cp .env.example .env   # Fill in DATABASE_URL, Supabase, JWT secrets, Brevo API key
npm run db:check       # Verify PostgreSQL TLS connection
npm run migrate        # Apply migrations 001–008
npm run dev            # Start API on http://localhost:5000
```

### Frontend (`Frontend/`)
```bash
cd Frontend
npm install
# Create .env.local with:
# NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
# NEXT_PUBLIC_SUPABASE_URL=<your-supabase-url>
# NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-supabase-publishable-key>
npm run dev            # Start Next.js on http://localhost:3000
```

> **Note**: Never commit `.env`, `.env.local`, database passwords, JWT secrets, `SUPABASE_SERVICE_ROLE_KEY`, or `BREVO_API_KEY` to Git.
