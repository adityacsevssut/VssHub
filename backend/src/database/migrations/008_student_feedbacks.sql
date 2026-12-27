-- Migration 008: Public Student Feedback Submissions (shown in Verified Student Feedback)
CREATE TABLE IF NOT EXISTS student_feedbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 5 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_feedbacks_created_at
  ON student_feedbacks(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_student_feedbacks_user_id
  ON student_feedbacks(user_id);

DROP TRIGGER IF EXISTS trg_student_feedbacks_updated_at ON student_feedbacks;
CREATE TRIGGER trg_student_feedbacks_updated_at
  BEFORE UPDATE ON student_feedbacks
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
