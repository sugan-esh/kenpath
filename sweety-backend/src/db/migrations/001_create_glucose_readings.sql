-- Migration: Mirrors the glucose_readings table in sweety_db
-- Safe to run multiple times (idempotent).

CREATE TABLE IF NOT EXISTS glucose_readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  time_slot VARCHAR(32) NOT NULL,
  value INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT unique_daily_slot
    UNIQUE (user_id, reading_date, time_slot),

  CONSTRAINT valid_time_slot
    CHECK (time_slot IN ('MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER')),

  CONSTRAINT glucose_readings_value_check
    CHECK (value >= 40 AND value <= 600)
);

CREATE INDEX IF NOT EXISTS idx_glucose_readings_user_date
  ON glucose_readings (user_id, reading_date DESC, time_slot);
