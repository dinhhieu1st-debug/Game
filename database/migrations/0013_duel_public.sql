CREATE TABLE IF NOT EXISTS duel_public (
  code TEXT PRIMARY KEY, game TEXT NOT NULL, host INTEGER NOT NULL REFERENCES users(id),
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS duel_open_game ON duel_public(game,expires);
CREATE INDEX IF NOT EXISTS duel_game_history ON duel_results(game,ended,user_id);
