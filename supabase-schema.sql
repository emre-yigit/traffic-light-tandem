-- Traffic Light Tandem - Supabase Schema
-- Run this in the Supabase SQL Editor

-- Rooms table
CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  status text DEFAULT 'waiting',
  round integer DEFAULT 0,
  round_duration_seconds integer,
  round_started_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Challenges table
CREATE TABLE challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL
);

-- Players table
CREATE TABLE players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES rooms(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL,
  description text NOT NULL,
  country_code text NOT NULL,
  gender_preference text[] DEFAULT '{men,women}',
  match_code text,
  is_creator boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Matches table
CREATE TABLE matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES rooms(id) ON DELETE CASCADE,
  round integer NOT NULL,
  player1_id uuid REFERENCES players(id) ON DELETE CASCADE,
  player2_id uuid REFERENCES players(id) ON DELETE CASCADE,
  challenge_id uuid REFERENCES challenges(id),
  player1_code text NOT NULL,
  player2_code text NOT NULL,
  completed boolean DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Indexes
CREATE INDEX idx_players_room_id ON players(room_id);
CREATE INDEX idx_matches_room_id ON matches(room_id);
CREATE INDEX idx_rooms_code ON rooms(code);

-- Seed challenges
INSERT INTO challenges (text) VALUES
  ('Ask your match: what''s the most surprising thing about living in this city?'),
  ('Find out: what''s one word in your match''s language you think everyone should know?'),
  ('Ask your match: what''s the weirdest food they''ve ever tried?'),
  ('Find out: if your match could live in any other country, which one and why?'),
  ('Ask your match: what''s their go-to karaoke song?'),
  ('Find out: what''s the funniest culture shock moment your match has experienced?'),
  ('Ask your match: what''s one thing they miss most from home?'),
  ('Find out: what''s a tradition from your match''s country that they love?'),
  ('Ask your match: what''s the best piece of advice they''ve ever received?'),
  ('Find out: if your match could have dinner with anyone (alive or dead), who would it be?');

-- Enable Row Level Security (permissive for this app)
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;

-- Allow all operations (no auth in this app)
CREATE POLICY "Allow all on rooms" ON rooms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on players" ON players FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on matches" ON matches FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on challenges" ON challenges FOR ALL USING (true) WITH CHECK (true);

-- Enable Realtime for these tables
ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE matches;
