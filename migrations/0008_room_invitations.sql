CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY,
  from_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_invitations_recipient_status
  ON invitations(to_user,status,created_at);
CREATE INDEX IF NOT EXISTS idx_invitations_room_status
  ON invitations(room_id,status,created_at);
