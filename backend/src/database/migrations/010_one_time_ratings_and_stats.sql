-- Migration 010: Enforce one-time ratings per user across Fyvora, Freelancers & Store Products

-- 1. One Fyvora feedback/rating per user
DELETE FROM student_feedbacks a
USING student_feedbacks b
WHERE a.user_id = b.user_id
  AND (a.created_at > b.created_at OR (a.created_at = b.created_at AND a.id > b.id));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_student_feedbacks_user_id'
  ) THEN
    ALTER TABLE student_feedbacks
      ADD CONSTRAINT uq_student_feedbacks_user_id UNIQUE (user_id);
  END IF;
END $$;

-- 2. One rating per reviewer per freelancer
DELETE FROM freelancer_ratings a
USING freelancer_ratings b
WHERE a.freelancer_id = b.freelancer_id
  AND a.reviewer_user_id = b.reviewer_user_id
  AND (a.created_at > b.created_at OR (a.created_at = b.created_at AND a.id > b.id));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_freelancer_ratings_freelancer_reviewer'
  ) THEN
    ALTER TABLE freelancer_ratings
      ADD CONSTRAINT uq_freelancer_ratings_freelancer_reviewer
      UNIQUE (freelancer_id, reviewer_user_id);
  END IF;
END $$;

-- 3. Store product ratings table (one rating per user per product)
CREATE TABLE IF NOT EXISTS product_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL CHECK (char_length(trim(product_id)) BETWEEN 1 AND 120),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT CHECK (review_text IS NULL OR char_length(review_text) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_product_ratings_product_user UNIQUE (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_product_ratings_product_created
  ON product_ratings(product_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_ratings_user_id
  ON product_ratings(user_id);

DROP TRIGGER IF EXISTS trg_product_ratings_updated_at ON product_ratings;
CREATE TRIGGER trg_product_ratings_updated_at
  BEFORE UPDATE ON product_ratings
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
