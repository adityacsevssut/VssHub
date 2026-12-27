-- Migration 006: Add service card thumbnail image columns to freelancer_profiles
ALTER TABLE freelancer_profiles
  ADD COLUMN IF NOT EXISTS thumbnail_url TEXT,
  ADD COLUMN IF NOT EXISTS thumbnail_storage_path TEXT;
