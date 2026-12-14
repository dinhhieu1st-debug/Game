CREATE INDEX IF NOT EXISTS idx_rooms_public_cursor
  ON rooms(status, visibility, created_at DESC, room_id DESC);
