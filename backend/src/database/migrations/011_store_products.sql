-- Migration 011: Dynamic Store Products Catalog (Managed via Developer Portal)
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY CHECK (char_length(trim(id)) BETWEEN 2 AND 120),
  category_id TEXT NOT NULL CHECK (
    category_id IN ('resume-cv', 'ppt-templates', 'personal-portfolio', 'dsa-coding')
  ),
  sub_domain TEXT NOT NULL CHECK (char_length(trim(sub_domain)) BETWEEN 1 AND 120),
  dsa_main_filter TEXT,
  dsa_sub_filter TEXT,
  dsa_resource_type TEXT CHECK (
    dsa_resource_type IS NULL OR dsa_resource_type IN ('practice', 'notes')
  ),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 240),
  description TEXT NOT NULL CHECK (char_length(trim(description)) BETWEEN 5 AND 4000),
  format TEXT NOT NULL CHECK (char_length(trim(format)) BETWEEN 2 AND 120),
  badge TEXT,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  original_price NUMERIC(10, 2) CHECK (original_price IS NULL OR original_price >= 0),
  image_url TEXT NOT NULL,
  images TEXT[] NOT NULL DEFAULT '{}',
  image_storage_paths TEXT[] NOT NULL DEFAULT '{}',
  demo_url TEXT,
  download_url TEXT,
  tech_stack TEXT[] NOT NULL DEFAULT '{}',
  notes_details JSONB,
  what_you_get JSONB,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category_published
  ON products(category_id, is_published, created_at DESC);

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
