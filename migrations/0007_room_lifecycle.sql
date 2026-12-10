ALTER TABLE rooms ADD COLUMN visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','private'));
ALTER TABLE rooms ADD COLUMN started_at TEXT;
ALTER TABLE rooms ADD COLUMN finished_at TEXT;
ALTER TABLE rooms ADD COLUMN expires_at TEXT;
UPDATE rooms SET expires_at=datetime('now','+1 day') WHERE status IN ('waiting','closed','finished') AND expires_at IS NULL;
UPDATE rooms SET started_at=updated_at WHERE status IN ('playing','sam-check') AND started_at IS NULL;
UPDATE rooms SET finished_at=updated_at WHERE status='finished' AND finished_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_rooms_expiry ON rooms(status,expires_at);
