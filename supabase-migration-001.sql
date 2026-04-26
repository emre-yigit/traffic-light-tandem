-- Migration: Replace single match_code with player1_code + player2_code on matches table
-- Run this if you already have the old schema set up

-- Add new columns
ALTER TABLE matches ADD COLUMN player1_code text;
ALTER TABLE matches ADD COLUMN player2_code text;

-- Copy old match_code to both columns for any existing data
UPDATE matches SET player1_code = match_code, player2_code = match_code WHERE match_code IS NOT NULL;

-- Drop old column
ALTER TABLE matches DROP COLUMN match_code;

-- Make new columns NOT NULL
ALTER TABLE matches ALTER COLUMN player1_code SET NOT NULL;
ALTER TABLE matches ALTER COLUMN player2_code SET NOT NULL;
