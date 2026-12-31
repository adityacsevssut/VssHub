-- Migration 018: Merge PPT Templates into GD Templates and add AI Products category

-- 1. Drop any existing CHECK constraint on products.category_id
DO $$
DECLARE
  con RECORD;
BEGIN
  FOR con IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY (c.conkey)
    WHERE t.relname = 'products'
      AND c.contype = 'c'
      AND a.attname = 'category_id'
  LOOP
    EXECUTE format('ALTER TABLE products DROP CONSTRAINT %I', con.conname);
  END LOOP;
END $$;

-- 2. Move any existing ppt-templates rows into GD Templates (resume-cv) with sub_domain = 'ppt'
UPDATE products
SET
  category_id = 'resume-cv',
  sub_domain = 'ppt'
WHERE category_id = 'ppt-templates';

-- 3. Enforce updated 4-category constraint
ALTER TABLE products
  ADD CONSTRAINT products_category_id_check CHECK (
    category_id IN ('resume-cv', 'personal-portfolio', 'dsa-coding', 'ai-products')
  );
