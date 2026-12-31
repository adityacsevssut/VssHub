-- Migration 019: Allow up to 5 freelancer domains (adding App Development)
-- and remove retired "Model Fine-Tuning & Deployment" skill tag from existing rows.

ALTER TABLE freelancer_profiles
  DROP CONSTRAINT IF EXISTS freelancer_profiles_role_count_check;

ALTER TABLE freelancer_profiles
  ADD CONSTRAINT freelancer_profiles_role_count_check
  CHECK (role_count >= 1 AND role_count <= 5);

UPDATE freelancer_profiles
SET custom_core_skills = array_remove(custom_core_skills, 'Model Fine-Tuning & Deployment')
WHERE 'Model Fine-Tuning & Deployment' = ANY (custom_core_skills);
