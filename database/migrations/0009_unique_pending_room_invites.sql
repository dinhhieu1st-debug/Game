CREATE UNIQUE INDEX IF NOT EXISTS idx_invitations_unique_pending
  ON invitations(from_user,to_user,room_id) WHERE status='pending';
