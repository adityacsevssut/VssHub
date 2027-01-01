-- Migration 022: 48-Hour Chat Image Auto-Deletion & Completed-Project Chat Termination

-- 1) Track 48-hour expiry & deletion status on chat message attachments
ALTER TABLE project_messages
  ADD COLUMN IF NOT EXISTS attachment_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS attachment_deleted_at TIMESTAMPTZ;

-- Backfill existing chat images so they expire 48 hours after creation
UPDATE project_messages
SET attachment_expires_at = created_at + INTERVAL '48 hours'
WHERE attachment_kind = 'image'
  AND attachment_expires_at IS NULL;

-- Update constraints so purged image rows remain readable with a tombstone notice
ALTER TABLE project_messages
  DROP CONSTRAINT IF EXISTS chk_project_messages_has_content,
  DROP CONSTRAINT IF EXISTS chk_project_messages_attachment_consistency;

ALTER TABLE project_messages
  ADD CONSTRAINT chk_project_messages_has_content CHECK (
    (text IS NOT NULL AND char_length(btrim(text)) > 0)
    OR attachment_storage_path IS NOT NULL
    OR attachment_deleted_at IS NOT NULL
  ),
  ADD CONSTRAINT chk_project_messages_attachment_consistency CHECK (
    (attachment_storage_path IS NULL AND attachment_kind IS NULL AND attachment_deleted_at IS NULL)
    OR (attachment_storage_path IS NOT NULL AND attachment_kind IS NOT NULL AND attachment_name IS NOT NULL)
    OR (attachment_storage_path IS NULL AND attachment_kind IN ('image', 'file') AND attachment_deleted_at IS NOT NULL)
  );

CREATE INDEX IF NOT EXISTS idx_project_messages_expired_images
  ON project_messages(attachment_expires_at)
  WHERE attachment_kind = 'image'
    AND attachment_storage_path IS NOT NULL
    AND attachment_deleted_at IS NULL;

-- 2) Track mutual chat termination (enabled only once final_paid = TRUE)
ALTER TABLE project_requests
  ADD COLUMN IF NOT EXISTS chat_terminated BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS chat_terminated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS chat_terminated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS chat_terminated_by_role TEXT;

ALTER TABLE project_requests
  DROP CONSTRAINT IF EXISTS chk_project_requests_terminated_role;

ALTER TABLE project_requests
  ADD CONSTRAINT chk_project_requests_terminated_role CHECK (
    chat_terminated_by_role IS NULL OR chat_terminated_by_role IN ('student', 'freelancer')
  );
