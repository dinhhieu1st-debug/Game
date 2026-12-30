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
