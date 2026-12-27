-- Migration 005: Freelancer Profiles with Supabase Storage Avatar & Fixed 'On Campus' Status
CREATE TABLE IF NOT EXISTS freelancer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  role_title TEXT NOT NULL CHECK (char_length(trim(role_title)) >= 2),
  domain TEXT NOT NULL CHECK (char_length(trim(domain)) >= 2),
  specialist_in TEXT,
  custom_categories TEXT[] NOT NULL DEFAULT '{}',
  custom_core_skills TEXT[] NOT NULL DEFAULT '{}',
  portfolio_url TEXT,
  telegram_url TEXT,
  linkedin_url TEXT,
  avatar_url TEXT,
  avatar_storage_path TEXT,
  status TEXT NOT NULL DEFAULT 'On Campus' CHECK (status = 'On Campus'),
  response_time TEXT NOT NULL DEFAULT '~15m',
  starting_price INTEGER NOT NULL DEFAULT 99 CHECK (starting_price >= 1),
  bio TEXT NOT NULL,
  skills TEXT[] NOT NULL DEFAULT '{}',
  achievements TEXT[] NOT NULL DEFAULT '{}',
  rating NUMERIC(2,1) NOT NULL DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5),
  projects_count INTEGER NOT NULL DEFAULT 0 CHECK (projects_count >= 0),
  kudos_count INTEGER NOT NULL DEFAULT 0 CHECK (kudos_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_freelancer_profiles_active
  ON freelancer_profiles(is_active, rating DESC);

DROP TRIGGER IF EXISTS trg_freelancer_profiles_updated_at ON freelancer_profiles;
CREATE TRIGGER trg_freelancer_profiles_updated_at
  BEFORE UPDATE ON freelancer_profiles
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
