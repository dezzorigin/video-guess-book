-- Coloverate Booth Realtime Sessions & WebRTC Audio Signaling
CREATE TABLE IF NOT EXISTS booth_sessions (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  event_title TEXT NOT NULL,
  event_venue TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT 'waiting',
  guest_name TEXT NOT NULL DEFAULT '',
  guest_origin TEXT NOT NULL DEFAULT '',
  frame_style TEXT NOT NULL DEFAULT 'classic-wide',
  theme TEXT NOT NULL DEFAULT 'emerald-ivory',
  audio_mode TEXT NOT NULL DEFAULT 'pending',
  phone_connected INTEGER NOT NULL DEFAULT 0,
  phone_offer TEXT,
  ipad_answer TEXT,
  phone_ice TEXT NOT NULL DEFAULT '[]',
  ipad_ice TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_booth_sessions_updated ON booth_sessions(updated_at);
