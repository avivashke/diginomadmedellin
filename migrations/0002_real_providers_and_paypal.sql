-- Migration 0002: providers.website_url for real Medellín directory listings
-- The column is created by 0001_init.sql. This file stays as a no-op so D1
-- databases that already recorded 0002, and databases created by the app
-- bootstrap (which already has website_url), both apply the chain cleanly.
-- Keeping an ALTER TABLE here made `migrations apply` fail with
-- "duplicate column name: website_url" on bootstrapped databases and stopped
-- 0003 and 0004 from running.
SELECT 1;
