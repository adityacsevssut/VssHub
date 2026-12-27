-- Migration 004: Add student stream column (B.Tech, M.Tech, or custom Other)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS stream TEXT;
