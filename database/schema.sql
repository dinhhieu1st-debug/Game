CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, coins INTEGER NOT NULL DEFAULT 1000, is_suspended INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS invitations (id TEXT PRIMARY KEY, from_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, to_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, room_id TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_invitations_recipient_status ON invitations(to_user,status,created_at);
CREATE INDEX IF NOT EXISTS idx_invitations_room_status ON invitations(room_id,status,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_invitations_unique_pending ON invitations(from_user,to_user,room_id) WHERE status='pending';
CREATE TABLE IF NOT EXISTS rooms (room_id TEXT PRIMARY KEY, name TEXT NOT NULL, game_type TEXT NOT NULL DEFAULT 'sam', owner_id INTEGER, max_players INTEGER NOT NULL, player_count INTEGER NOT NULL DEFAULT 0, player_ids TEXT NOT NULL DEFAULT '[]', status TEXT NOT NULL, visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','private')), started_at TEXT, finished_at TEXT, expires_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_rooms_status_updated ON rooms(status,updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_rooms_public_cursor ON rooms(status,visibility,created_at DESC,room_id DESC);
CREATE TABLE IF NOT EXISTS player_profiles (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, display_name TEXT NOT NULL DEFAULT '', avatar_id TEXT NOT NULL DEFAULT 'avatar-default', theme_id TEXT NOT NULL DEFAULT 'spring', card_back_id TEXT NOT NULL DEFAULT 'jade', title_id TEXT NOT NULL DEFAULT '', xp INTEGER NOT NULL DEFAULT 0, style_points INTEGER NOT NULL DEFAULT 0, games_played INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, current_streak INTEGER NOT NULL DEFAULT 0, best_streak INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS game_history (id INTEGER PRIMARY KEY AUTOINCREMENT, round_id TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, room_id TEXT NOT NULL, game_type TEXT NOT NULL, is_winner INTEGER NOT NULL, points_delta INTEGER NOT NULL DEFAULT 0, cards_left INTEGER NOT NULL DEFAULT 0, completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(round_id,user_id));
CREATE INDEX IF NOT EXISTS idx_game_history_user_completed ON game_history(user_id,completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_game_history_room ON game_history(room_id,completed_at DESC);
CREATE TABLE IF NOT EXISTS user_achievements (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, achievement_key TEXT NOT NULL, earned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,achievement_key));
CREATE TABLE IF NOT EXISTS friends (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, friend_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,friend_id), CHECK(user_id<>friend_id));
CREATE TABLE IF NOT EXISTS friend_requests (id TEXT PRIMARY KEY, from_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, to_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(from_user,to_user), CHECK(from_user<>to_user));
CREATE TABLE IF NOT EXISTS blocked_users (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, blocked_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,blocked_user_id), CHECK(user_id<>blocked_user_id));
CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, payload TEXT NOT NULL DEFAULT '{}', is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id,is_read,created_at DESC);
CREATE TABLE IF NOT EXISTS player_reports (id TEXT PRIMARY KEY, reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, reported_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, reason TEXT NOT NULL, details TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','reviewing','resolved','dismissed')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, CHECK(reporter_id<>reported_user_id));
CREATE TABLE IF NOT EXISTS mission_claims (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, mission_key TEXT NOT NULL, period_key TEXT NOT NULL, claimed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,mission_key,period_key));
CREATE TABLE IF NOT EXISTS store_items (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('theme','card-back','title')), cost INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS user_inventory (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, item_id TEXT NOT NULL REFERENCES store_items(id), acquired_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,item_id));
CREATE TABLE IF NOT EXISTS admin_roles (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, role TEXT NOT NULL DEFAULT 'admin', granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS admin_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, admin_id INTEGER NOT NULL REFERENCES users(id), action TEXT NOT NULL, target_type TEXT NOT NULL, target_id TEXT NOT NULL, details TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS tai_xiu_rooms (room_id TEXT PRIMARY KEY, room_name TEXT NOT NULL, owner_id INTEGER NOT NULL REFERENCES users(id), room_status TEXT NOT NULL CHECK(room_status IN ('WAITING','ACTIVE','PAUSED','CLOSED')), player_count INTEGER NOT NULL DEFAULT 1, max_players INTEGER NOT NULL DEFAULT 10, min_bet INTEGER NOT NULL DEFAULT 1000, max_bet INTEGER NOT NULL DEFAULT 1000000, total_bet_limit INTEGER NOT NULL DEFAULT 100000000, betting_duration INTEGER NOT NULL DEFAULT 20000, result_duration INTEGER NOT NULL DEFAULT 5000, current_round_id TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS tai_xiu_room_members (room_id TEXT NOT NULL REFERENCES tai_xiu_rooms(room_id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, nickname TEXT NOT NULL, connection_status TEXT NOT NULL DEFAULT 'OFFLINE' CHECK(connection_status IN ('ONLINE','DISCONNECTED','RECONNECTING','OFFLINE')), membership_status TEXT NOT NULL DEFAULT 'JOINED' CHECK(membership_status IN ('JOINED','LEFT')), joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(room_id,user_id));
CREATE INDEX IF NOT EXISTS idx_tai_xiu_members_user ON tai_xiu_room_members(user_id,membership_status);
CREATE TABLE IF NOT EXISTS tai_xiu_rounds (id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES tai_xiu_rooms(room_id), round_number INTEGER NOT NULL, status TEXT NOT NULL, server_seed_hash TEXT NOT NULL, server_seed TEXT, client_seed TEXT NOT NULL DEFAULT '', phase TEXT NOT NULL, phase_started_at INTEGER NOT NULL, phase_ends_at INTEGER NOT NULL, dice_1 INTEGER, dice_2 INTEGER, dice_3 INTEGER, total INTEGER, outcome TEXT, started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, generated_at TEXT, settled_at INTEGER, fairness_proof TEXT, UNIQUE(room_id,round_number));
CREATE INDEX IF NOT EXISTS idx_tai_xiu_rounds_room ON tai_xiu_rounds(room_id,round_number DESC);
CREATE TABLE IF NOT EXISTS tai_xiu_bets (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), room_id TEXT NOT NULL REFERENCES tai_xiu_rooms(room_id), round_id TEXT NOT NULL REFERENCES tai_xiu_rounds(id), bet_type TEXT NOT NULL CHECK(bet_type IN ('TAI','XIU')), bet_amount INTEGER NOT NULL CHECK(bet_amount BETWEEN 1000 AND 1000000), payout_multiplier INTEGER NOT NULL DEFAULT 2, status TEXT NOT NULL CHECK(status IN ('PENDING','ACCEPTED','REJECTED','WON','LOST','REFUNDED')), idempotency_key TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, settled_at TEXT, UNIQUE(user_id,idempotency_key));
CREATE INDEX IF NOT EXISTS idx_tai_xiu_bets_round ON tai_xiu_bets(room_id,round_id,status);
CREATE INDEX IF NOT EXISTS idx_tai_xiu_bets_user ON tai_xiu_bets(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS tai_xiu_settlements (id TEXT PRIMARY KEY, bet_id TEXT NOT NULL UNIQUE REFERENCES tai_xiu_bets(id), user_id INTEGER NOT NULL REFERENCES users(id), round_id TEXT NOT NULL REFERENCES tai_xiu_rounds(id), stake_amount INTEGER NOT NULL, payout_amount INTEGER NOT NULL, profit_amount INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS tai_xiu_wallet_transactions (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), transaction_type TEXT NOT NULL CHECK(transaction_type IN ('BET_DEBIT','WIN_CREDIT','REFUND','ADMIN_ADJUSTMENT','BONUS_CREDIT')), amount INTEGER NOT NULL, balance_before INTEGER NOT NULL, balance_after INTEGER NOT NULL, reference_id TEXT NOT NULL, idempotency_key TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_tai_xiu_wallet_user ON tai_xiu_wallet_transactions(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS tai_xiu_audit_logs (id TEXT PRIMARY KEY, actor_id INTEGER REFERENCES users(id), action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, old_value TEXT NOT NULL DEFAULT '{}', new_value TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
INSERT OR IGNORE INTO store_items(id,name,description,kind,cost) VALUES('theme-spring','Xuân Ngọc','Bàn chơi tông ngọc và hoa xuân.','theme',45),('theme-autumn','Thu Mộc','Bàn chơi sắc gỗ và vàng ấm.','theme',60),('back-lantern','Đèn Hội Quán','Mặt lưng bài họa tiết đèn lồng.','card-back',35),('title-poet','Thi Khách','Danh hiệu trang trí hồ sơ.','title',80);
CREATE TABLE IF NOT EXISTS chess_rooms(
 id TEXT PRIMARY KEY, name TEXT NOT NULL, owner INTEGER NOT NULL, guest INTEGER,
 status TEXT NOT NULL, private INTEGER NOT NULL, locked INTEGER NOT NULL, spectators INTEGER NOT NULL,
 time TEXT NOT NULL, rated INTEGER NOT NULL, quick INTEGER NOT NULL, elo INTEGER NOT NULL,
 created INTEGER NOT NULL, updated INTEGER NOT NULL, version INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS chess_directory ON chess_rooms(private,status,updated);
CREATE TABLE IF NOT EXISTS chess_ratings(
 user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 rating INTEGER DEFAULT 1200, games INTEGER DEFAULT 0, wins INTEGER DEFAULT 0,
 draws INTEGER DEFAULT 0, losses INTEGER DEFAULT 0, highest INTEGER DEFAULT 1200, updated INTEGER);
CREATE TABLE IF NOT EXISTS chess_matches(
 id TEXT PRIMARY KEY,room_id TEXT NOT NULL,white_id INTEGER NOT NULL,black_id INTEGER NOT NULL,
 rated INTEGER NOT NULL,started INTEGER NOT NULL,finished INTEGER NOT NULL,result TEXT NOT NULL,
 reason TEXT NOT NULL,pgn TEXT NOT NULL,record TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS chess_white ON chess_matches(white_id,finished DESC);
CREATE INDEX IF NOT EXISTS chess_black ON chess_matches(black_id,finished DESC);
CREATE TABLE IF NOT EXISTS chess_rating_events(
 match_id TEXT REFERENCES chess_matches(id),user_id INTEGER,before INTEGER,delta INTEGER,
 PRIMARY KEY(match_id,user_id));

CREATE TABLE IF NOT EXISTS chess_moves(
 match_id TEXT NOT NULL REFERENCES chess_matches(id) ON DELETE CASCADE,
 ply INTEGER NOT NULL, from_square TEXT NOT NULL, to_square TEXT NOT NULL,
 promotion TEXT, san TEXT NOT NULL, uci TEXT NOT NULL, fen_after TEXT NOT NULL,
 white_time_ms INTEGER NOT NULL,black_time_ms INTEGER NOT NULL,created_at INTEGER NOT NULL,
 PRIMARY KEY(match_id,ply));

CREATE TABLE IF NOT EXISTS duel_results (
  match_id TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id),
  opponent INTEGER NOT NULL REFERENCES users(id), game TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK(outcome IN ('win','loss','draw')),
  points INTEGER NOT NULL, ended INTEGER NOT NULL, eligible INTEGER NOT NULL,
  PRIMARY KEY(match_id,user_id)
);
CREATE INDEX IF NOT EXISTS duel_recent ON duel_results(user_id,ended);
CREATE TABLE IF NOT EXISTS duel_rewards (
  match_id TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id),
  opponent INTEGER NOT NULL, amount INTEGER NOT NULL CHECK(amount>0),
  before_balance INTEGER NOT NULL, after_balance INTEGER NOT NULL, awarded INTEGER NOT NULL,
  PRIMARY KEY(match_id,user_id)
);
CREATE INDEX IF NOT EXISTS duel_daily ON duel_rewards(user_id,awarded);
CREATE TRIGGER IF NOT EXISTS duel_credit AFTER INSERT ON duel_rewards
BEGIN
  UPDATE users SET coins=coins+NEW.amount WHERE id=NEW.user_id;
END;
CREATE TRIGGER IF NOT EXISTS duel_record AFTER INSERT ON duel_results
BEGIN
  INSERT INTO player_profiles(user_id,games_played,wins)
  VALUES(NEW.user_id,1,NEW.outcome='win')
  ON CONFLICT(user_id) DO UPDATE SET games_played=games_played+1,wins=wins+(NEW.outcome='win');
  INSERT INTO duel_rewards(match_id,user_id,opponent,amount,before_balance,after_balance,awarded)
  SELECT NEW.match_id,id,NEW.opponent,5,coins,coins+5,NEW.ended FROM users
  WHERE id=NEW.user_id AND NEW.eligible=1 AND NEW.outcome='win'
    AND NOT EXISTS(SELECT 1 FROM duel_rewards WHERE user_id=NEW.user_id AND opponent=NEW.opponent AND awarded>NEW.ended-86400000)
    AND (SELECT count(*) FROM duel_rewards WHERE user_id=NEW.user_id AND awarded>NEW.ended-86400000)<5;
END;


CREATE TABLE IF NOT EXISTS duel_public (
  code TEXT PRIMARY KEY, game TEXT NOT NULL, host INTEGER NOT NULL REFERENCES users(id),
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS duel_open_game ON duel_public(game,expires);
CREATE INDEX IF NOT EXISTS duel_game_history ON duel_results(game,ended,user_id);
