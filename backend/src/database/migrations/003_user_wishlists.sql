-- Migration 003: User Wishlists (Persisted per authenticated user)
-- Uses TEXT product_id so it works seamlessly with catalog IDs today
-- and transitions cleanly when Phase 2 moves products into PostgreSQL.

CREATE TABLE IF NOT EXISTS user_wishlists (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL CHECK (char_length(trim(product_id)) BETWEEN 1 AND 120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_user_wishlists_user_created
  ON user_wishlists(user_id, created_at DESC);
