-- Migration 021: Project Requests, Real-Time Chat Messages & User Presence (Last Seen)
-- Keeps payment columns ready for future Razorpay verification while keeping checkout static for now.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_users_last_seen_at
  ON users(last_seen_at DESC)
  WHERE last_seen_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS project_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_code TEXT NOT NULL UNIQUE CHECK (project_code ~ '^FYV-PRJ-[A-Z0-9]{6,10}$'),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  freelancer_id UUID NOT NULL REFERENCES freelancer_profiles(id) ON DELETE CASCADE,
  freelancer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Snapshot metadata so completed/historical threads remain readable
  freelancer_name TEXT NOT NULL CHECK (char_length(btrim(freelancer_name)) >= 1),
  freelancer_role TEXT NOT NULL DEFAULT '',
  freelancer_domain TEXT NOT NULL DEFAULT '',
  freelancer_college TEXT NOT NULL DEFAULT '',
  freelancer_branch TEXT NOT NULL DEFAULT '',
  student_name TEXT NOT NULL CHECK (char_length(btrim(student_name)) >= 1),
  student_email TEXT NOT NULL,

  project_title TEXT NOT NULL CHECK (char_length(btrim(project_title)) BETWEEN 2 AND 160),
  requirement TEXT NOT NULL DEFAULT '' CHECK (char_length(requirement) <= 2000),

  -- Workflow state
  request_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  accepted_at TIMESTAMPTZ,
  starting_price INTEGER NOT NULL CHECK (starting_price >= 1 AND starting_price <= 1000000),
  total_price INTEGER NOT NULL CHECK (total_price >= 1 AND total_price <= 1000000),
  total_phases INTEGER NOT NULL DEFAULT 2 CHECK (total_phases BETWEEN 1 AND 5),
  completed_phases INTEGER NOT NULL DEFAULT 0 CHECK (completed_phases >= 0 AND completed_phases <= total_phases),
  advance_enabled BOOLEAN NOT NULL DEFAULT FALSE,

  -- Payment state (kept static until Razorpay verification phase is wired)
  advance_paid BOOLEAN NOT NULL DEFAULT FALSE,
  advance_paid_amount INTEGER NOT NULL DEFAULT 0 CHECK (advance_paid_amount >= 0),
  final_paid BOOLEAN NOT NULL DEFAULT FALSE,
  final_subtotal NUMERIC(10,2),
  final_platform_fee NUMERIC(10,2),
  final_tax NUMERIC(10,2),
  final_paid_total NUMERIC(10,2),

  -- Deliverable ZIP & lifecycle
  zip_storage_path TEXT,
  zip_file_name TEXT,
  zip_size_bytes INTEGER CHECK (zip_size_bytes IS NULL OR zip_size_bytes >= 0),
  zip_downloaded BOOLEAN NOT NULL DEFAULT FALSE,
  zip_downloaded_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  student_deleted_chat BOOLEAN NOT NULL DEFAULT FALSE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_project_requests_distinct_parties CHECK (student_id <> freelancer_user_id)
);

CREATE INDEX IF NOT EXISTS idx_project_requests_student_created
  ON project_requests(student_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_requests_freelancer_user_created
  ON project_requests(freelancer_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_project_requests_freelancer_id
  ON project_requests(freelancer_id);

CREATE INDEX IF NOT EXISTS idx_project_requests_student_accepted
  ON project_requests(student_id, request_accepted)
  WHERE student_deleted_chat = FALSE;

CREATE INDEX IF NOT EXISTS idx_project_requests_freelancer_accepted
  ON project_requests(freelancer_user_id, request_accepted);

CREATE INDEX IF NOT EXISTS idx_project_requests_active_updated
  ON project_requests(updated_at DESC)
  WHERE final_paid = FALSE;

DROP TRIGGER IF EXISTS trg_project_requests_updated_at ON project_requests;
CREATE TRIGGER trg_project_requests_updated_at
  BEFORE UPDATE ON project_requests
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS project_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES project_requests(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT CHECK (text IS NULL OR char_length(text) <= 2000),
  attachment_kind TEXT CHECK (attachment_kind IS NULL OR attachment_kind IN ('image', 'file')),
  attachment_name TEXT CHECK (attachment_name IS NULL OR char_length(attachment_name) <= 180),
  attachment_size_bytes INTEGER CHECK (
    attachment_size_bytes IS NULL OR (attachment_size_bytes > 0 AND attachment_size_bytes <= 15728640)
  ),
  attachment_mime_type TEXT CHECK (attachment_mime_type IS NULL OR char_length(attachment_mime_type) <= 120),
  attachment_storage_path TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_project_messages_has_content CHECK (
    (text IS NOT NULL AND char_length(btrim(text)) > 0)
    OR attachment_storage_path IS NOT NULL
  ),
  CONSTRAINT chk_project_messages_attachment_consistency CHECK (
    (attachment_storage_path IS NULL AND attachment_kind IS NULL)
    OR (attachment_storage_path IS NOT NULL AND attachment_kind IS NOT NULL AND attachment_name IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_project_messages_project_created
  ON project_messages(project_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_project_messages_unread
  ON project_messages(project_id, sender_id)
  WHERE read_at IS NULL;
