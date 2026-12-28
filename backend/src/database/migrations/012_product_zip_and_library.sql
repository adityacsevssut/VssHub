-- Migration 012: Product ZIP Archives (Private Storage) & User Library (Free Claims / Purchases)

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS zip_storage_path TEXT,
  ADD COLUMN IF NOT EXISTS zip_file_name TEXT,
  ADD COLUMN IF NOT EXISTS zip_size_bytes BIGINT CHECK (zip_size_bytes IS NULL OR zip_size_bytes >= 0);

CREATE TABLE IF NOT EXISTS user_products (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL,
  access_type TEXT NOT NULL DEFAULT 'free' CHECK (access_type IN ('free', 'paid')),
  amount_paid NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_user_products_user_claimed
  ON user_products(user_id, claimed_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_products_product_id
  ON user_products(product_id);
