-- Migration 024: 40-Minute Post-Completion Session Window & Auto-Termination
-- Keeps completed project cards & timeline visible to both student and freelancer for 40 minutes
-- (or until either side clicks Terminate Chat), then automatically terminates and cleans up chat storage.

ALTER TABLE project_requests
  ADD COLUMN IF NOT EXISTS session_expires_at TIMESTAMPTZ;

-- Backfill existing completed rows that are not yet terminated
UPDATE project_requests
SET session_expires_at = COALESCE(delivered_at, updated_at, NOW()) + INTERVAL '40 minutes'
WHERE final_paid = TRUE
  AND chat_terminated = FALSE
  AND session_expires_at IS NULL;

-- Allow 'system' role for automatic 40-minute session termination
ALTER TABLE project_requests
  DROP CONSTRAINT IF EXISTS chk_project_requests_terminated_role;

ALTER TABLE project_requests
  ADD CONSTRAINT chk_project_requests_terminated_role CHECK (
    chat_terminated_by_role IS NULL
    OR chat_terminated_by_role IN ('student', 'freelancer', 'system')
  );

CREATE INDEX IF NOT EXISTS idx_project_requests_session_expiry
  ON project_requests(session_expires_at)
  WHERE final_paid = TRUE
    AND chat_terminated = FALSE
    AND session_expires_at IS NOT NULL;
