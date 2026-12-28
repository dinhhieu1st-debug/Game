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
