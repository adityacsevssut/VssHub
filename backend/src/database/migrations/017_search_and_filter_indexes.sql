-- Migration 017: Targeted PostgreSQL Indexes for Search, Filtering, Pagination & Ambassador Lookups
-- Enables pg_trgm for fast case-insensitive substring (ILIKE '%term%') search without full table scans.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ==================== STORE PRODUCTS (filter, sort, pagination, search) ====================
CREATE INDEX IF NOT EXISTS idx_products_published_created
  ON products (created_at DESC)
  WHERE is_published = TRUE;

CREATE INDEX IF NOT EXISTS idx_products_cat_price
  ON products (category_id, price ASC, created_at DESC)
  WHERE is_published = TRUE;

CREATE INDEX IF NOT EXISTS idx_products_cat_subdomain
  ON products (category_id, sub_domain)
  WHERE is_published = TRUE AND sub_domain IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_products_dsa_filters
  ON products (dsa_main_filter, dsa_sub_filter, dsa_resource_type)
  WHERE is_published = TRUE AND category_id = 'dsa-coding';

CREATE INDEX IF NOT EXISTS idx_products_title_trgm
  ON products USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_products_desc_trgm
  ON products USING gin (description gin_trgm_ops);

-- ==================== FREELANCER PROFILES (verified feed, array filters, price sort, search) ====================
CREATE INDEX IF NOT EXISTS idx_fp_verified_feed
  ON freelancer_profiles (rating DESC, projects_count DESC, created_at DESC)
  WHERE is_active = TRUE AND verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_fp_verified_price
  ON freelancer_profiles (starting_price ASC, rating DESC)
  WHERE is_active = TRUE AND verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_fp_custom_categories_gin
  ON freelancer_profiles USING gin (custom_categories)
  WHERE is_active = TRUE AND verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_fp_core_skills_gin
  ON freelancer_profiles USING gin (custom_core_skills)
  WHERE is_active = TRUE AND verification_status = 'verified';

CREATE INDEX IF NOT EXISTS idx_fp_role_trgm
  ON freelancer_profiles USING gin (role_title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_fp_domain_trgm
  ON freelancer_profiles USING gin (domain gin_trgm_ops);

-- ==================== USERS (ambassador college join & freelancer name search) ====================
CREATE INDEX IF NOT EXISTS idx_users_college_norm
  ON users (lower(btrim(college)))
  WHERE is_active = TRUE AND college IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_full_name_trgm
  ON users USING gin (full_name gin_trgm_ops);
