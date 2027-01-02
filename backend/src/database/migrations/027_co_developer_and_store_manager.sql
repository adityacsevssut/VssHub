-- Migration 027: Co-Developer & Store Manager Hierarchy
-- Role hierarchy:
--   Developer (DEVELOPER_EMAILS env) -> creates Co-Developers & Student Ambassadors
--   Co-Developer (role = 'co_developer') -> verifies User Govt ID freelancers & creates Store Managers
--   Manager (role = 'manager') -> adds store category items and can ONLY edit/delete items they created

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('student', 'freelancer', 'ambassador', 'co_developer', 'manager', 'admin'));

CREATE INDEX IF NOT EXISTS idx_products_created_by ON products (created_by);
