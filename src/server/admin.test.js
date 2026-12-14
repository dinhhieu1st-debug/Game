import { describe, expect, it } from 'vitest';
import { adminRoutes } from './admin.js';

class AdminDb {
  users = new Map([[1, { id: 1, is_suspended: 0 }], [2, { id: 2, is_suspended: 0 }]]);
  roles = new Set([1]);
  sessions = new Set([2]);
  passwords = new Map([[1, 'admin-hash'], [2, 'player-hash']]);
  coins = new Map([[1, 1000], [2, 500]]);
  profiles = new Map([[1, { display_name: 'admin', style_points: 10 }], [2, { display_name: 'player', style_points: 20 }]]);
  reports = new Map([['report-1', { id: 'report-1', status: 'pending' }]]);
  logs = [];
  notifications = [];

  prepare(sql) {
    const statement = { sql, params: [], bind: (...params) => { statement.params = params; return statement; } };
    statement.first = async () => {
      const p = statement.params;
      if (sql.includes("SELECT role FROM admin_roles")) return this.roles.has(p[0]) ? { role: 'admin' } : null;
      if (sql === 'SELECT id,is_suspended FROM users WHERE id=?') return this.users.get(p[0]) || null;
      if (sql === 'SELECT COUNT(*) AS count FROM users WHERE is_suspended=0') return { count: [...this.users.values()].filter(row=>!row.is_suspended).length };
      if (sql === 'SELECT id FROM users WHERE id=?') return this.users.get(p[0]) ? { id: p[0] } : null;
      if (sql === 'SELECT coins AS balance FROM users WHERE id=?') return this.users.has(p[0]) ? { balance: this.coins.get(p[0]) } : null;
      if (sql === 'SELECT style_points AS balance FROM player_profiles WHERE user_id=?') return this.profiles.has(p[0]) ? { balance: this.profiles.get(p[0]).style_points } : null;
      if (sql === 'SELECT id FROM player_reports WHERE id=?') return this.reports.get(p[0]) || null;
      return null;
    };
    statement.all = async () => ({ results: [] });
    statement.run = async () => {
      const p = statement.params;
      if (sql.startsWith('INSERT INTO admin_logs')) this.logs.push({ adminId: p[0], action: p[1], targetType: p[2], targetId: p[3], details: p[4] });
      if (sql.startsWith('UPDATE users SET password_hash=')) {
        const row=this.users.get(p[1]);if(row){this.passwords.set(p[1],p[0]);return {meta:{changes:1}}}return {meta:{changes:0}};
      }
      if (sql.startsWith('DELETE FROM sessions WHERE user_id=')) { const existed=this.sessions.delete(p[0]);return {meta:{changes:existed?1:0}}; }
      if (sql.startsWith('UPDATE admin_logs SET action=')) {
        const log = this.logs.find(entry => entry.adminId === p[2] && entry.targetType === p[3] && entry.targetId === p[4] && entry.details === p[5]);
        if (log) { log.action = p[0]; log.details = p[1]; }
      }
      return { meta: { changes: 1 } };
    };
    return statement;
  }

  async batch(statements) {
    let changes = 0;
    return statements.map(statement => {
      const { sql, params: p } = statement;
      if (sql.startsWith('UPDATE users SET is_suspended=')) {
        const row = this.users.get(p[1]), changed = !!row && row.is_suspended !== p[2];
        if (changed) row.is_suspended = p[0];
        changes = changed ? 1 : 0;
      } else if (sql.startsWith('UPDATE users SET coins=coins+')) {
        const [delta,id,guardDelta,max]=p,current=this.coins.get(id),changed=current!==undefined&&current+guardDelta>=0&&current+guardDelta<=max;
        if(changed)this.coins.set(id,current+delta);changes=changed?1:0;
      } else if (sql.startsWith('INSERT OR IGNORE INTO player_profiles')) {
        const id=p[0];if(this.users.has(id)&&!this.profiles.has(id))this.profiles.set(id,{display_name:`u${id}`,style_points:0});changes=0;
      } else if (sql.startsWith('UPDATE player_profiles SET style_points=')) {
        const [delta,id,guardDelta,max]=p,current=this.profiles.get(id)?.style_points,changed=current!==undefined&&current+guardDelta>=0&&current+guardDelta<=max;
        if(changed)this.profiles.get(id).style_points=current+delta;changes=changed?1:0;
      } else if (sql.startsWith('UPDATE player_profiles SET display_name=')) {
        const [name,id]=p,row=this.profiles.get(id),changed=!!row&&row.display_name!==name;if(changed)row.display_name=name;changes=changed?1:0;
      } else if (sql.startsWith('UPDATE player_reports SET status=')) {
        const row = this.reports.get(p[1]), changed = !!row && row.status !== p[2];
        if (changed) row.status = p[0];
        changes = changed ? 1 : 0;
      } else if (sql.startsWith('INSERT INTO notifications')) {
        const payload=JSON.parse(p[0]);for(const user of this.users.values())if(!user.is_suspended)this.notifications.push({userId:user.id,kind:'announcement',payload});changes=this.notifications.length;
      } else if (sql.startsWith('INSERT INTO admin_logs')) {
        if (!sql.includes('WHERE changes()=1') || changes === 1) this.logs.push({ adminId: p[0], action: p[1], targetType: p[2], targetId: p[3], details: p[4] });
        changes = !sql.includes('WHERE changes()=1') || changes === 1 ? 1 : 0;
      } else if (sql.startsWith('DELETE FROM sessions')) {
        const removed = changes === 1 && this.sessions.delete(p[0]);
        changes = removed ? 1 : 0;
      } else throw new Error(`Unexpected batch SQL: ${sql}`);
      return { meta: { changes } };
    });
  }
}

function call(db, path, userId, method = 'GET', options = {}) {
  const url = new URL(`https://game.test${path}`);
  const headers = options.body ? { 'content-type': 'application/json' } : {};
  return adminRoutes(new Request(url, { method, headers, ...(options.body ? { body: JSON.stringify(options.body) } : {}) }), { DB: db, ...options.env }, url, async () => userId ? { id: userId, username: `u${userId}` } : null);
}

describe('admin authorization and moderation routes', () => {
  it('sends an audited announcement to all active accounts only',async()=>{
    const db=new AdminDb();db.users.set(3,{id:3,is_suspended:1});
    const response=await call(db,'/api/admin/announcements',1,'POST',{body:{title:'Bảo trì máy chủ',message:'Máy chủ bảo trì lúc 22:00 hôm nay.'}});
    expect(response.status).toBe(200);expect(await response.json()).toMatchObject({ok:true,recipients:2});
    expect(db.notifications).toHaveLength(2);expect(db.notifications[0]).toMatchObject({userId:1,kind:'announcement',payload:{title:'Bảo trì máy chủ',message:'Máy chủ bảo trì lúc 22:00 hôm nay.'}});
    expect(db.logs[0]).toMatchObject({action:'broadcast-announcement',targetType:'users',targetId:'all'});
  });

  it('rejects announcements from non-admins and invalid content',async()=>{
    const db=new AdminDb();
    expect((await call(db,'/api/admin/announcements',2,'POST',{body:{title:'Tin mới',message:'Thông báo thử nghiệm.'}})).status).toBe(403);
    expect((await call(db,'/api/admin/announcements',1,'POST',{body:{title:'a',message:'x'}})).status).toBe(400);
    expect(db.notifications).toHaveLength(0);expect(db.logs).toHaveLength(0);
  });

  it('requires admin role for account adjustments',async()=>{
    const db=new AdminDb();
    expect((await call(db,'/api/admin/users/2/adjust',2,'POST',{body:{currency:'coins',delta:50,reason:'support credit'}})).status).toBe(403);
    expect(db.coins.get(2)).toBe(500);
  });

  it('adjusts virtual balances in both directions and audits the reason',async()=>{
    const db=new AdminDb();
    const added=await call(db,'/api/admin/users/2/adjust',1,'POST',{body:{currency:'coins',delta:250,reason:'Customer support grant'}});
    expect(added.status).toBe(200);expect(await added.json()).toMatchObject({balance:750});
    expect(db.logs[0]).toMatchObject({action:'adjust-coins'});expect(JSON.parse(db.logs[0].details)).toMatchObject({delta:250,reason:'Customer support grant'});
    const removed=await call(db,'/api/admin/users/2/adjust',1,'POST',{body:{currency:'style_points',delta:-5,reason:'Correct duplicate reward'}});
    expect(removed.status).toBe(200);expect((await removed.json()).balance).toBe(15);
    expect(db.logs[1].action).toBe('adjust-style-points');
  });

  it('rejects unsafe balance changes without modifying state or logging',async()=>{
    const db=new AdminDb();
    expect((await call(db,'/api/admin/users/2/adjust',1,'POST',{body:{currency:'coins',delta:-501,reason:'Correct account balance'}})).status).toBe(409);
    expect((await call(db,'/api/admin/users/2/adjust',1,'POST',{body:{currency:'cash',delta:2,reason:'Invalid currency test'}})).status).toBe(400);
    expect(db.coins.get(2)).toBe(500);expect(db.logs).toHaveLength(0);
  });

  it('changes a display name with an audit and resets password while revoking sessions',async()=>{
    const db=new AdminDb();
    expect((await call(db,'/api/admin/users/2/display-name',1,'POST',{body:{displayName:'Người chơi mới',reason:'Player requested profile update'}})).status).toBe(200);
    expect(db.profiles.get(2).display_name).toBe('Người chơi mới');expect(db.logs[0].action).toBe('edit-display-name');
    const reset=await call(db,'/api/admin/users/2/password',1,'POST',{body:{password:'temporary-password-123',reason:'Player account recovery request'}});
    expect(reset.status).toBe(200);expect(db.passwords.get(2)).toMatch(/^pbkdf2\$100000\$/);expect(db.sessions.has(2)).toBe(false);
    expect((await reset.json()).sessionsRevoked).toBe(1);expect(db.logs[1].action).toBe('reset-password');
    expect((await call(db,'/api/admin/users/1/password',1,'POST',{body:{password:'temporary-password-123',reason:'Admin self reset attempt'}})).status).toBe(409);
  });

  it('rejects anonymous and non-admin access before changing account state', async () => {
    const db = new AdminDb();
    expect((await call(db, '/api/admin/users/2/suspend', null, 'POST')).status).toBe(401);
    expect((await call(db, '/api/admin/users/2/suspend', 2, 'POST')).status).toBe(403);
    expect(db.users.get(2).is_suspended).toBe(0);
    expect(db.logs).toHaveLength(0);
  });

  it('prevents self-suspension and only logs actual suspend/unsuspend transitions', async () => {
    const db = new AdminDb();
    expect((await call(db, '/api/admin/users/1/suspend', 1, 'POST')).status).toBe(409);
    const suspended = await call(db, '/api/admin/users/2/suspend', 1, 'POST');
    expect(suspended.status).toBe(200);
    expect(db.users.get(2).is_suspended).toBe(1);
    expect(db.sessions.has(2)).toBe(false);
    expect(db.logs).toHaveLength(1);
    expect((await call(db, '/api/admin/users/2/suspend', 1, 'POST')).status).toBe(409);
    expect(db.logs).toHaveLength(1);
    expect((await call(db, '/api/admin/users/2/unsuspend', 1, 'POST')).status).toBe(200);
    expect(db.users.get(2).is_suspended).toBe(0);
    expect(db.logs).toHaveLength(2);
  });

  it('only logs a real report status transition and distinguishes missing reports', async () => {
    const db = new AdminDb();
    expect((await call(db, '/api/admin/reports/report-1/resolved', 1, 'POST')).status).toBe(200);
    expect(db.reports.get('report-1').status).toBe('resolved');
    expect(db.logs).toHaveLength(1);
    expect((await call(db, '/api/admin/reports/report-1/resolved', 1, 'POST')).status).toBe(409);
    expect((await call(db, '/api/admin/reports/missing/resolved', 1, 'POST')).status).toBe(404);
    expect(db.logs).toHaveLength(1);
  });

  it('requires a reason and records the admin room-close outcome around the DO action', async () => {
    const db = new AdminDb();
    let calls = 0, actionPath = '';
    const ROOMS = { idFromName: id => id, get: () => ({ fetch: async request => { calls++; actionPath = new URL(request.url).pathname; return new Response(JSON.stringify({ ok: true }), { status: 200 }); } }) };
    const path = '/api/admin/rooms/ROOM01/close';
    expect((await call(db, path, 1, 'POST', { env: { ROOMS } })).status).toBe(400);
    expect((await call(db, path, 1, 'POST', { env: { ROOMS }, body: { reason: 'too short' } })).status).toBe(400);
    expect(calls).toBe(0);

    const response = await call(db, path, 1, 'POST', { env: { ROOMS }, body: { reason: 'Reported room abuse, ticket MOD-42.' } });
    expect(response.status).toBe(200);
    expect(actionPath).toBe('/admin-close');
    expect(calls).toBe(1);
    expect(db.logs).toHaveLength(1);
    expect(db.logs[0].action).toBe('close-room');
    expect(JSON.parse(db.logs[0].details)).toMatchObject({ reason: 'Reported room abuse, ticket MOD-42.', outcome: 'applied' });
  });

  it('records a rejected room-close result without claiming the room was closed', async () => {
    const db = new AdminDb();
    const ROOMS = { idFromName: id => id, get: () => ({ fetch: async () => new Response(JSON.stringify({ error: 'Room already closed.' }), { status: 409 }) }) };
    const response = await call(db, '/api/admin/rooms/ROOM01/close', 1, 'POST', { env: { ROOMS }, body: { reason: 'Duplicate moderation request.' } });
    expect(response.status).toBe(409);
    expect(db.logs).toHaveLength(1);
    expect(db.logs[0].action).toBe('close-room-rejected');
    expect(JSON.parse(db.logs[0].details)).toMatchObject({ outcome: 'rejected', reason: 'Duplicate moderation request.' });
  });

  it('preserves an audit record with uncertain outcome when the DO call fails', async () => {
    const db = new AdminDb();
    const ROOMS = { idFromName: id => id, get: () => ({ fetch: async () => { throw new Error('simulated network failure'); } }) };
    const response = await call(db, '/api/admin/rooms/ROOM01/close', 1, 'POST', { env: { ROOMS }, body: { reason: 'Investigating a reported exploit.' } });
    expect(response.status).toBe(503);
    expect(db.logs).toHaveLength(1);
    expect(db.logs[0].action).toBe('close-room-uncertain');
    expect(JSON.parse(db.logs[0].details)).toMatchObject({ outcome: 'uncertain', reason: 'Investigating a reported exploit.' });
  });
});
