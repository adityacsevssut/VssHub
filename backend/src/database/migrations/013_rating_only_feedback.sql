-- Migration 013: Allow rating-only submissions on student_feedbacks (message optional)

ALTER TABLE student_feedbacks
  ALTER COLUMN message DROP NOT NULL;

ALTER TABLE student_feedbacks
  DROP CONSTRAINT IF EXISTS student_feedbacks_message_check;

ALTER TABLE student_feedbacks
  ADD CONSTRAINT student_feedbacks_message_check
  CHECK (
    message IS NULL
    OR (char_length(trim(message)) >= 5 AND char_length(trim(message)) <= 500)
  );
