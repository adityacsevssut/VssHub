-- Migration 023: Tighten Chat File Attachment Size Limit to 500 KB (512,000 bytes)
-- Keeps existing larger legacy records untouched if any exist by using NOT VALID,
-- while enforcing <= 500 KB on every new chat file attachment inserted going forward.

ALTER TABLE project_messages
  DROP CONSTRAINT IF EXISTS project_messages_attachment_size_bytes_check;

ALTER TABLE project_messages
  ADD CONSTRAINT project_messages_attachment_size_bytes_check
  CHECK (
    attachment_size_bytes IS NULL
    OR (attachment_size_bytes > 0 AND attachment_size_bytes <= 512000)
  ) NOT VALID;
