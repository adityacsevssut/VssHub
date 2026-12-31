-- Migration 015: Campus Student Ambassadors & Freelancer Verification Workflow
-- 1) Allows role = 'ambassador' on users with one unique ambassador per college (case/space-insensitive).
-- 2) Tracks verification_status ('pending' | 'verified' | 'rejected'), verifier, timestamp, and rejection note on freelancer_profiles.
-- 3) Backfills existing active freelancer_profiles to 'verified' so no live profiles disappear.

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'users'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
      AND pg_get_constraintdef(oid) ILIKE '%freelancer%'
  LOOP
    EXECUTE format('ALTER TABLE users DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('student', 'freelancer', 'ambassador', 'admin'));

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS ambassador_college TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_ambassador_per_college
  ON users (lower(btrim(ambassador_college)))
  WHERE role = 'ambassador' AND ambassador_college IS NOT NULL;

ALTER TABLE freelancer_profiles
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS verification_note TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'freelancer_profiles'::regclass
      AND conname = 'freelancer_profiles_verification_status_check'
  ) THEN
    ALTER TABLE freelancer_profiles
      ADD CONSTRAINT freelancer_profiles_verification_status_check
      CHECK (verification_status IN ('pending', 'verified', 'rejected'));
  END IF;
END $$;

UPDATE freelancer_profiles
SET verification_status = 'verified',
    verified_at = COALESCE(verified_at, NOW())
WHERE verification_status = 'pending'
  AND is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_freelancer_profiles_verification_status
  ON freelancer_profiles(verification_status, created_at DESC);
