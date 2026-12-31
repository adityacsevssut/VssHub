-- Migration 020: Normalize existing personal-portfolio sub_domain values
-- to the new two-subcategory structure ('portfolio', 'ui-projects').

UPDATE products
SET sub_domain = 'portfolio'
WHERE category_id = 'personal-portfolio'
  AND sub_domain NOT IN ('portfolio', 'ui-projects');
