-- Migration 0002: Add website_url to providers for real Medellín directory listings
ALTER TABLE providers ADD COLUMN website_url TEXT;
