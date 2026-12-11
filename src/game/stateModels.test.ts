import { describe, expect, it } from 'vitest';
import { applyRoomStateModels, assertRoomStateTransition } from './stateModels';
import { roomCanStart } from './roomLifecycle';

function state(status = 'waiting') {
  const players = [
    { id: 'a', connected: true, ready: false },
    { id: 'b', connected: true, ready: false },
  ];
  return { roomId: 'ROOM01', maxPlayers: 2, status, players, members: players.map(player => ({ ...player })), kickedIds: [], events: [] as unknown[] };
}

describe('separate persisted room, match and member states', () => {
  it('allows valid readiness, dealing, play and post-game transitions', () => {
    const waiting = applyRoomStateModels(state());
    const ready = state();
    ready.players.forEach(player => { player.ready = true; });
    ready.members!.forEach(member => { member.ready = true; });
    assertRoomStateTransition(waiting, ready);
    const dealing = { ...ready, status: 'starting', matchId: 'match-1' };
    assertRoomStateTransition(applyRoomStateModels(ready), dealing);
    const playing = { ...dealing, status: 'playing' };
    assertRoomStateTransition(applyRoomStateModels(dealing), playing);
    const finished = { ...playing, status: 'finished', results: [{ id: 'a' }] };
    assertRoomStateTransition(applyRoomStateModels(playing), finished);
  });

  it('rejects impossible room, match and terminal member transitions', () => {
    const waiting = applyRoomStateModels(state());
    const skippedDealing = { ...state('playing'), matchId: 'match-1' };
    expect(() => assertRoomStateTransition(waiting, skippedDealing)).toThrow('Invalid match state transition: CREATED -> PLAYING');

    const kicked = state();
    kicked.kickedIds = ['a'];
    const kickedState = applyRoomStateModels(kicked);
    const rejoined = state();
    expect(() => assertRoomStateTransition(kickedState, rejoined)).toThrow('Invalid member state transition for a: KICKED -> JOINED');
  });

  it('projects the legacy waiting status into explicit room and match states', () => {
    const room = applyRoomStateModels(state());
    expect(room.roomState).toBe('WAITING');
    expect(room.matchState).toBe('CREATED');
    expect(room.memberStates).toEqual({ a: 'JOINED', b: 'JOINED' });
  });

  it('makes readiness a room state while preserving per-member readiness', () => {
    const room = state();
    room.players.forEach(player => { player.ready = true; });
    room.members!.forEach(member => { member.ready = true; });
    const normalized = applyRoomStateModels(room);
    expect(normalized.roomState).toBe('READY');
    expect(normalized.matchState).toBe('CREATED');
    expect(normalized.players.map(player => player.memberState)).toEqual(['READY', 'READY']);
    expect(roomCanStart(normalized as never, 2)).toBe(true);
    expect(roomCanStart({ ...normalized, roomState: 'WAITING' } as never, 2)).toBe(false);
  });

  it('separates room in-game state from match dealing and playing substates', () => {
    const dealing = { ...state('sam-check'), matchId: 'match-1' };
    expect(applyRoomStateModels(dealing)).toMatchObject({ roomState: 'IN_GAME', matchState: 'DEALING' });
    const playing = { ...state('playing'), matchId: 'match-1' };
    expect(applyRoomStateModels(playing)).toMatchObject({ roomState: 'IN_GAME', matchState: 'PLAYING' });
  });

  it('keeps a finished match in post-game while the room returns to waiting', () => {
    const rematch = { ...state('waiting'), matchId: 'match-1', matchState: 'FINISHED' as const, results: [{ id: 'a' }] };
    expect(applyRoomStateModels(rematch)).toMatchObject({ roomState: 'WAITING', matchState: 'FINISHED' });
  });

  it('tracks disconnect, forfeit, leave and kick independently from room state', () => {
    const room = state('playing') as ReturnType<typeof state> & { matchId: string };
    room.matchId = 'match-1';
    room.members![0].connected = false;
    room.members![0].reconnectUntil = Date.now() + 60_000;
    room.players[0].connected = false;
    room.players[0].reconnectUntil = room.members[0].reconnectUntil;
    room.players[1].forfeited = true;
    room.members = [room.members[0]];
    room.players.push({ id: 'c', connected: false });
    room.kickedIds = ['d'];
    const normalized = applyRoomStateModels(room);
    expect(normalized.memberStates).toMatchObject({ a: 'DISCONNECTED', b: 'FORFEITED', c: 'LEFT', d: 'KICKED' });
  });

  it('marks an active match aborted when its room closes without results', () => {
    expect(applyRoomStateModels({ ...state('closed'), matchId: 'match-1' })).toMatchObject({ roomState: 'CLOSED', matchState: 'ABORTED' });
    expect(applyRoomStateModels({ ...state('finished'), matchId: 'match-1', results: [{ id: 'a' }] })).toMatchObject({ roomState: 'POST_GAME', matchState: 'FINISHED' });
  });
});
