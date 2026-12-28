ALTER TABLE users ADD COLUMN is_suspended INTEGER NOT NULL DEFAULT 0;
INSERT OR IGNORE INTO admin_roles(user_id,role) SELECT id,'admin' FROM users WHERE username='admin';
