-- Migration 025: Open FYVORA to Both Students & General Users
-- 1) Student dynamic year tracking (admission_year, passout_year)
-- 2) Non-student User profile fields (organization_name, years_of_experience)
-- 3) Non-student Freelancer Government ID type (Aadhaar, Voter ID, Driving Licence)
--    Private ID file continues using existing encrypted/private `student_id_storage_path` column.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS admission_year INTEGER,
  ADD COLUMN IF NOT EXISTS passout_year INTEGER,
  ADD COLUMN IF NOT EXISTS organization_name TEXT,
  ADD COLUMN IF NOT EXISTS years_of_experience NUMERIC(4,1),
  ADD COLUMN IF NOT EXISTS govt_id_type TEXT;

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS chk_users_admission_year,
  DROP CONSTRAINT IF EXISTS chk_users_passout_year,
  DROP CONSTRAINT IF EXISTS chk_users_years_range,
  DROP CONSTRAINT IF EXISTS chk_users_experience_range,
  DROP CONSTRAINT IF EXISTS chk_users_govt_id_type;

ALTER TABLE users
  ADD CONSTRAINT chk_users_admission_year CHECK (
    admission_year IS NULL OR (admission_year BETWEEN 1990 AND 2100)
  ),
  ADD CONSTRAINT chk_users_passout_year CHECK (
    passout_year IS NULL OR (passout_year BETWEEN 1990 AND 2110)
  ),
  ADD CONSTRAINT chk_users_years_range CHECK (
    admission_year IS NULL OR passout_year IS NULL OR passout_year >= admission_year
  ),
  ADD CONSTRAINT chk_users_experience_range CHECK (
    years_of_experience IS NULL OR (years_of_experience >= 0 AND years_of_experience <= 60)
  ),
  ADD CONSTRAINT chk_users_govt_id_type CHECK (
    govt_id_type IS NULL OR govt_id_type IN ('Aadhaar', 'Voter ID', 'Driving Licence')
  );
