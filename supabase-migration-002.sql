-- Migration 002: Add gender_preference to players, round timer fields to rooms
-- Run this in the Supabase SQL Editor

-- Add gender_preference column (array of text: 'men', 'women')
ALTER TABLE players ADD COLUMN IF NOT EXISTS gender_preference text[] DEFAULT '{men,women}';

-- Add round timer fields to rooms
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS round_duration_seconds integer;
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS round_started_at timestamptz;
