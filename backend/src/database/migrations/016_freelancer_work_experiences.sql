-- Migration 016: Replace achievements with structured multiple Work Experiences on freelancer_profiles
ALTER TABLE freelancer_profiles
  ADD COLUMN IF NOT EXISTS work_experiences JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE freelancer_profiles
  DROP COLUMN IF EXISTS achievements;
