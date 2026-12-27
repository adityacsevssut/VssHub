-- Migration 007: Authenticated Freelancer Ratings & Reviews (1 rating per user per completed project)
CREATE TABLE IF NOT EXISTS freelancer_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id) ON DELETE CASCADE,
  reviewer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_ref TEXT NOT NULL CHECK (char_length(trim(project_ref)) BETWEEN 3 AND 120),
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT CHECK (review_text IS NULL OR char_length(review_text) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (freelancer_id, reviewer_user_id, project_ref)
);

CREATE INDEX IF NOT EXISTS idx_freelancer_ratings_freelancer_created
  ON freelancer_ratings(freelancer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_freelancer_ratings_reviewer
  ON freelancer_ratings(reviewer_user_id);

DROP TRIGGER IF EXISTS trg_freelancer_ratings_updated_at ON freelancer_ratings;
CREATE TRIGGER trg_freelancer_ratings_updated_at
  BEFORE UPDATE ON freelancer_ratings
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
