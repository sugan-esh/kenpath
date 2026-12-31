-- Migration: Add optional profile details and preferences to users table
-- Safe to run multiple times (idempotent). Does not recreate or modify existing rows.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS phone_number VARCHAR(30),
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS glucose_unit VARCHAR(10) NOT NULL DEFAULT 'mg/dL',
  ADD COLUMN IF NOT EXISTS email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS daily_reading_reminder BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_glucose_unit_check'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT users_glucose_unit_check
      CHECK (glucose_unit IN ('mg/dL'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_lower_email
  ON users (LOWER(email));
