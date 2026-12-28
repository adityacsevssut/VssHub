-- Migration 009: Dynamic User Carts + Optional Wishlist Item Snapshots
-- Stores safe item metadata so cart and wishlist load reliably from PostgreSQL
-- before Phase 2 migrates the full store catalog into the database.

CREATE TABLE IF NOT EXISTS user_carts (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL CHECK (char_length(trim(product_id)) BETWEEN 1 AND 120),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 240),
  category_id TEXT,
  format TEXT,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  original_price NUMERIC(10, 2) CHECK (original_price IS NULL OR original_price >= 0),
  image_url TEXT,
  demo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_user_carts_user_created
  ON user_carts(user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_user_carts_updated_at ON user_carts;
CREATE TRIGGER trg_user_carts_updated_at
  BEFORE UPDATE ON user_carts
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

ALTER TABLE user_wishlists
  ADD COLUMN IF NOT EXISTS item_snapshot JSONB;
