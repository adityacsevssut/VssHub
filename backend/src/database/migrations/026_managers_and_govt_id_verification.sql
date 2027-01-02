-- Migration 026: Manager Role for Non-Student Government ID Freelancer Verification
-- Developers create/manage Manager accounts in the Developer Panel.
-- Managers log in to a dedicated locked `/manager` dashboard to verify or reject User freelancers
-- who uploaded a Government ID (Aadhaar, Voter ID, or Driving Licence).

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('student', 'freelancer', 'ambassador', 'manager', 'admin'));
