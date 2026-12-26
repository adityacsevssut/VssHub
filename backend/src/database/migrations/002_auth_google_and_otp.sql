-- Migration 002: Supabase Google OAuth & Forgot-Password Email OTP Schema
-- Non-destructive upgrade on top of 001_initial_auth_schema.sql.

-- Google-first users start without a password until they set one via Forgot Password OTP.
ALTER TABLE users
  ALTER COLUMN password_hash DROP NOT NULL;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS auth_provider TEXT NOT NULL DEFAULT 'google'
    CHECK (auth_provider IN ('google', 'email')),
  ADD COLUMN IF NOT EXISTS supabase_user_id UUID UNIQUE,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS student_completed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_users_supabase_user_id ON users(supabase_user_id);

-- Stores HMAC-SHA256 hashed 6-digit OTPs and single-use reset tokens (never plaintext).
CREATE TABLE IF NOT EXISTS password_reset_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (email = lower(email)),
  otp_hash TEXT NOT NULL,
  reset_token_hash TEXT UNIQUE,
  reset_token_expires_at TIMESTAMPTZ,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 5 CHECK (max_attempts >= 1),
  expires_at TIMESTAMPTZ NOT NULL,
  resend_available_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  requested_ip INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_otps_user_created
  ON password_reset_otps(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_email
  ON password_reset_otps(email);
CREATE INDEX IF NOT EXISTS idx_password_reset_otps_expires_at
  ON password_reset_otps(expires_at);
