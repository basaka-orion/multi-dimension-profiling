-- ═══════════════════════════════════════════════════════════════
-- Psychometric Data Collection Table
-- Run this SQL in Insforge Dashboard → SQL Editor
-- ═══════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS psychometric_responses (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at    TIMESTAMPTZ DEFAULT now(),
  session_id    TEXT NOT NULL,
  module        TEXT NOT NULL,              -- 'cognitive', 'personality', 'avg', etc.
  module_type   TEXT NOT NULL,              -- 'questionnaire', 'avg', 'game', 'cat', 'anchor'
  answers       JSONB NOT NULL DEFAULT '{}',
  started_at    TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ,
  duration_ms   INTEGER,
  device        TEXT,
  user_agent    TEXT,
  screen_size   TEXT
);

-- Index for session-level queries
CREATE INDEX IF NOT EXISTS idx_psy_session ON psychometric_responses(session_id);
-- Index for module-level analysis
CREATE INDEX IF NOT EXISTS idx_psy_module ON psychometric_responses(module, module_type);
-- Index for time range queries
CREATE INDEX IF NOT EXISTS idx_psy_created ON psychometric_responses(created_at);

-- ═══════════════════════════════════════════════════════════════
-- Enable Row Level Security (all records readable for analysis)
-- ═══════════════════════════════════════════════════════════════
ALTER TABLE psychometric_responses ENABLE ROW LEVEL SECURITY;

-- Allow anon inserts (data collection from frontend)
CREATE POLICY "Allow anonymous inserts"
  ON psychometric_responses FOR INSERT
  TO anon
  WITH CHECK (true);

-- Allow authenticated reads (for admin/analysis)
CREATE POLICY "Allow authenticated reads"
  ON psychometric_responses FOR SELECT
  TO authenticated
  USING (true);

-- Also allow anon reads (for export function)
CREATE POLICY "Allow anonymous reads"
  ON psychometric_responses FOR SELECT
  TO anon
  USING (true);
