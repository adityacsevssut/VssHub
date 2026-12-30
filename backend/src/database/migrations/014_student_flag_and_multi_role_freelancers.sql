-- Migration 014: Student/non-student flag, private Student ID card path,
-- multi-role freelancer entries (1-4 roles), and individual service pricing.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS is_student BOOLEAN,
  ADD COLUMN IF NOT EXISTS student_id_storage_path TEXT,
  ADD COLUMN IF NOT EXISTS student_id_uploaded_at TIMESTAMPTZ;

-- Backfill existing completed college accounts as students so they keep access
UPDATE users
SET is_student = TRUE
WHERE is_student IS NULL
  AND student_completed = TRUE
  AND college IS NOT NULL
  AND char_length(trim(college)) > 0;

ALTER TABLE freelancer_profiles
  ADD COLUMN IF NOT EXISTS role_count INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS role_entries JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS service_prices JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'freelancer_profiles_role_count_check'
  ) THEN
    ALTER TABLE freelancer_profiles
      ADD CONSTRAINT freelancer_profiles_role_count_check
      CHECK (role_count >= 1 AND role_count <= 4);
  END IF;
END $$;
