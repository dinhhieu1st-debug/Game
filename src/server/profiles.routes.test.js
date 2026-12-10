import { describe, expect, it } from 'vitest';
import { profileRoutes } from './profiles.js';

class ProfileDb {
  users = new Map([[1, { id: 1, username: 'alice', created_at: '2026-01-01' }], [2, { id: 2, username: 'bob', created_at: '2026-02-01' }]]);
  profiles = new Map([[1, { user_id: 1, display_name: 'Alice', avatar_id: 'avatar-default', theme_id: 'spring', card_back_id: 'jade', title_id: null, xp: 175, style_points: 24, games_played: 5, wins: 2, current_streak: 1, best_streak: 2 }]]);
  histories = [{ user_id: 1, room_id: 'ROOM01', game_type: 'sam', is_winner: 1, points_delta: 20, cards_left: 0, completed_at: '2026-03-01 10:00:00' }];
  achievements = [{ user_id: 1, key: 'first-game', earned_at: '2026-03-01 10:00:00' }];
  statements = [];

  prepare(sql) {
    const statement = { sql, params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      const p = statement.params;
      if (sql === 'SELECT username FROM users WHERE id=?') return this.users.get(p[0]) || null;
      if (sql.includes('SELECT p.*,u.username,u.created_at AS joinedAt')) {
        const profile = this.profiles.get(p[0]), user = this.users.get(p[0]);
        return profile && user ? { ...profile, username: user.username, joinedAt: user.created_at } : null;
      }
      return null;
    };
    statement.all = async () => {
      const p = statement.params;
      if (sql.includes('FROM user_achievements')) return { results: this.achievements.filter(row => row.user_id === p[0]) };
      if (sql.includes('FROM game_history WHERE user_id=?')) return { results: this.histories.filter(row => row.user_id === p[0]) };
      if (sql.startsWith('SELECT u.id,u.username,COALESCE(p.xp,0)')) { this.statements.push(sql); return { results: [] }; }
      return { results: [] };
    };
    statement.run = async () => {
      const p = statement.params;
      if (sql.startsWith('INSERT INTO player_profiles(user_id,display_name)')) {
        const prior = this.profiles.get(p[0]);
        if (!prior) this.profiles.set(p[0], { user_id: p[0], display_name: p[1], avatar_id: 'avatar-default', theme_id: 'spring', card_back_id: 'jade', title_id: null, xp: 0, style_points: 0, games_played: 0, wins: 0, current_streak: 0, best_streak: 0 });
        else if (sql.includes('DO UPDATE SET display_name=excluded.display_name')) this.profiles.set(p[0], { ...prior, display_name: p[1] });
      }
      return { meta: { changes: 1 } };
    };
    return statement;
  }
}

function route(db, path, { method = 'GET', userId = 1, body } = {}) {
  const url = new URL(`https://game.test${path}`);
  return profileRoutes(new Request(url, { method, ...(body ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) }), { DB: db }, url, async () => userId ? { id: userId, username: db.users.get(userId)?.username } : null);
}

describe('profile, history, public profile and leaderboard routes', () => {
  it('requires a session for private profile and history routes', async () => {
    const db = new ProfileDb();
    expect((await route(db, '/api/profile', { userId: null })).status).toBe(401);
    expect((await route(db, '/api/history', { userId: null })).status).toBe(401);
    expect(db.profiles.get(1).display_name).toBe('Alice');
  });

  it('returns only the caller profile and updates only that caller display name', async () => {
    const db = new ProfileDb();
    const response = await route(db, '/api/profile', { userId: 1, method: 'PATCH', body: { displayName: 'Alice New', userId: 2 } });
    expect(response.status).toBe(200);
    expect((await response.json()).profile).toMatchObject({ id: 1, username: 'alice', displayName: 'Alice New', xp: 175, gamesPlayed: 5, wins: 2, winRate: 40 });
    expect(db.profiles.get(1).display_name).toBe('Alice New');
    expect(db.profiles.has(2)).toBe(false);
  });

  it('rejects invalid display names without writing profile data', async () => {
    const db = new ProfileDb();
    const response = await route(db, '/api/profile', { method: 'PATCH', body: { displayName: 'x' } });
    expect(response.status).toBe(400);
    expect(db.profiles.get(1).display_name).toBe('Alice');
  });

  it('scopes history to the authenticated user and returns public achievements', async () => {
    const db = new ProfileDb();
    expect((await (await route(db, '/api/history', { userId: 1 })).json()).history).toHaveLength(1);
    expect((await (await route(db, '/api/history', { userId: 2 })).json()).history).toHaveLength(0);
    const publicProfile = await route(db, '/api/profile/1', { userId: null });
    expect(publicProfile.status).toBe(200);
    expect(await publicProfile.json()).toMatchObject({ profile: { id: 1 }, achievements: [{ key: 'first-game' }] });
  });

  it('whitelists leaderboard sort and period inputs before composing SQL', async () => {
    const db = new ProfileDb();
    const response = await route(db, "/api/leaderboard?metric=xp%20DESC;DROP%20TABLE%20users&period=unknown", { userId: null });
    expect(response.status).toBe(200);
    expect(db.statements[0]).toContain('ORDER BY xp DESC,u.username LIMIT 50');
    expect(db.statements[0]).not.toContain('DROP TABLE');
  });
});
