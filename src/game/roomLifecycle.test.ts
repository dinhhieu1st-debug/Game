import { describe, expect, it } from 'vitest';
import { closeWaitingRoom, expireDisconnectedMembers, kickWaitingMember, leaveRoom, markRoomMemberDisconnected, restoreRoomMemberConnection, roomCanStart, roomIsFinished, roomIsPlaying, roomIsSamCheck, setRoomMemberReady, transferRoomHost, type RoomLifecycleState } from './roomLifecycle';

const waitingRoom = (): RoomLifecycleState => ({
  status: 'waiting',
  owner: 'a',
  players: [
    { id: 'a', name: 'Owner', connected: true, ready: false },
    { id: 'b', name: 'Player B', connected: true, ready: false },
    { id: 'c', name: 'Player C', connected: false, ready: false },
  ],
  events: [],
});

describe('room lifecycle policies', () => {
  it('starts one 60-second disconnect grace and clears it when the same member reconnects', () => {
    const disconnected = markRoomMemberDisconnected(waitingRoom(), 'a', 1_000);
    expect(disconnected.ok).toBe(true);
    if (!disconnected.ok) return;
    expect(disconnected.state.players[0]).toMatchObject({ connected: false, reconnectUntil: 61_000 });
    expect(disconnected.state.memberStates).toMatchObject({ a: 'DISCONNECTED' });
    const repeated = markRoomMemberDisconnected(disconnected.state, 'a', 20_000);
    expect(repeated.ok).toBe(false);
    const restored = restoreRoomMemberConnection(disconnected.state, 'a');
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.state.players[0]).toMatchObject({ connected: true });
    expect(restored.state.players[0]).not.toHaveProperty('reconnectUntil');
    expect(restored.state.memberStates).toMatchObject({ a: 'JOINED' });
    expect(restored.state.events.at(-1)).toMatchObject({ type: 'member-reconnected', playerId: 'a' });
  });

  it('expires a disconnected waiting owner after grace, transfers host, and frees the seat', () => {
    const disconnected = markRoomMemberDisconnected(waitingRoom(), 'a', 1_000);
    if (!disconnected.ok) throw new Error('Expected owner disconnect to be recorded.');
    expect(expireDisconnectedMembers(disconnected.state, 60_999).expiredIds).toEqual([]);
    const expired = expireDisconnectedMembers(disconnected.state, 61_000);
    expect(expired.expiredIds).toEqual(['a']);
    expect(expired.state.owner).toBe('b');
    expect(expired.state.players.map(player => player.id)).toEqual(['b', 'c']);
    expect(expired.state.events).toContainEqual(expect.objectContaining({ type: 'disconnect-grace-expired', playerId: 'a' }));
  });

  it('forfeits an active disconnected member after grace without changing the match roster', () => {
    const state = { ...waitingRoom(), status: 'playing' as const, turn: 1, hands: { a: ['3'], b: ['4'], c: ['5'] } };
    const disconnected = markRoomMemberDisconnected(state, 'b', 2_000);
    if (!disconnected.ok) throw new Error('Expected active player disconnect to be recorded.');
    const expired = expireDisconnectedMembers(disconnected.state, 62_000);
    expect(expired.expiredIds).toEqual(['b']);
    expect(expired.state.players.map(player => player.id)).toEqual(['a', 'b', 'c']);
    expect(expired.state.players[1]).toMatchObject({ forfeited: true, connected: false });
    expect(expired.state.members?.map(member => member.id)).toEqual(['a', 'c']);
    expect(expired.state.turn).toBe(1);
    expect(expired.state.hands).toEqual(state.hands);
  });

  it('restricts kick to the owner in a waiting room and records removed members', () => {
    const state = waitingRoom();
    expect(kickWaitingMember(state, 'b', 'c').ok).toBe(false);
    const result = kickWaitingMember(state, 'a', 'b');
    expect(result.ok && result.state.players.map(player => player.id)).toEqual(['a', 'c']);
    expect(result.ok && result.state.kickedIds).toContain('b');
    expect(result.ok && result.state.memberStates).toMatchObject({ b: 'KICKED' });
    expect(kickWaitingMember({ ...state, status: 'playing' }, 'a', 'b').ok).toBe(false);
  });

  it('transfers host only to another connected member without changing match seats', () => {
    const state = waitingRoom();
    const result = transferRoomHost(state, 'a', 'b');
    expect(result.ok && result.state.owner).toBe('b');
    expect(result.ok && result.state.players.map(player => player.id)).toEqual(state.players.map(player => player.id));
    expect(transferRoomHost(state, 'a', 'c').ok).toBe(false);
    expect(transferRoomHost(state, 'b', 'a').ok).toBe(false);
  });

  it('lets only the owner close a waiting or completed room and rejects closing an active match', () => {
    const state = { status: 'waiting' as const, owner: 'a', players: [{ id: 'a' }, { id: 'b' }], events: [] };
    expect(closeWaitingRoom(state, 'b').ok).toBe(false);
    const closed = closeWaitingRoom(state, 'a');
    expect(closed.ok && closed.state).toMatchObject({ status: 'closed', owner: null });
    expect(closeWaitingRoom({ ...state, status: 'playing' }, 'a').ok).toBe(false);
    expect(closeWaitingRoom({ ...state, status: 'finished' }, 'a').ok).toBe(true);
    expect(closeWaitingRoom({ ...state, status: 'finished' }, 'b').ok).toBe(false);
  });

  it('changes ready state only for a member while the room is waiting', () => {
    const state = waitingRoom();
    const ready = setRoomMemberReady(state, 'b', true);
    expect(ready.ok).toBe(true);
    if (!ready.ok) return;
    expect(ready.state.players[1].ready).toBe(true);
    expect(ready.state.memberStates).toMatchObject({ b: 'READY' });
    expect(state.players[1].ready).toBe(false);
    expect(setRoomMemberReady(state, 'missing', true).ok).toBe(false);
    expect(setRoomMemberReady({ ...state, status: 'playing' }, 'b', true).ok).toBe(false);
  });

  it('removes a waiting member without transferring a different owner', () => {
    const result = leaveRoom(waitingRoom(), 'b');
    expect(result.ok).toBe(true);
    if (!result.ok || result.alreadyLeft) return;
    expect(result.state.players.map(player => player.id)).toEqual(['a', 'c']);
    expect(result.state.owner).toBe('a');
  });

  it('transfers ownership by stable seat order even when the member array is reordered', () => {
    const state: RoomLifecycleState = { status: 'waiting', owner: 'a', players: [{ id: 'c', seatIndex: 2, connected: true }, { id: 'a', seatIndex: 0, connected: true }, { id: 'b', seatIndex: 1, connected: true }], events: [] };
    const result = leaveRoom(state, 'a');
    expect(result.ok && result.state.owner).toBe('b');
  });

  it('transfers ownership to the earliest connected member and records the event', () => {
    const result = leaveRoom(waitingRoom(), 'a');
    expect(result.ok).toBe(true);
    if (!result.ok || result.alreadyLeft) return;
    expect(result.state.owner).toBe('b');
    expect(result.state.events).toEqual([{ type: 'host-transfer', from: 'a', to: 'b', name: 'Player B' }]);
  });

  it('closes an empty room and makes repeated leave idempotent', () => {
    const onePlayer: RoomLifecycleState = { status: 'waiting', owner: 'a', players: [{ id: 'a' }], events: [] };
    const left = leaveRoom(onePlayer, 'a');
    expect(left.ok).toBe(true);
    if (!left.ok || left.alreadyLeft) return;
    expect(left.state.status).toBe('closed');
    expect(left.state.owner).toBeNull();
    expect(leaveRoom(left.state, 'a')).toMatchObject({ ok: true, alreadyLeft: true });
  });

  it('forfeits an active participant without changing match seats and transfers an exiting owner', () => {
    const active = { ...waitingRoom(), status: 'playing' as const };
    const result = leaveRoom(active, 'a');
    expect(result.ok).toBe(true);
    if (!result.ok || result.alreadyLeft) return;
    expect(result.state.status).toBe('playing');
    expect(result.state.players.map(player => player.id)).toEqual(['a', 'b', 'c']);
    expect(result.state.players[0]).toMatchObject({ forfeited: true, connected: false });
    expect(result.state.members?.map(member => member.id)).toEqual(['b', 'c']);
    expect(result.state.owner).toBe('b');
    expect(result.state.events).toEqual([
      { type: 'forfeit', playerId: 'a', name: 'Owner', policy: 'game-timeout-actions' },
      { type: 'host-transfer', from: 'a', to: 'b', name: 'Player B' },
    ]);
    expect(result.state.memberStates).toMatchObject({ a: 'FORFEITED' });
  });

  it('starts only when every distinct player is connected and ready', () => {
    const state = waitingRoom();
    expect(roomCanStart(state, 4)).toBe(false);
    const ready = { ...state, players: state.players.slice(0, 2).map(player => ({ ...player, ready: true })) };
    expect(roomCanStart(ready, 4)).toBe(true);
    expect(roomCanStart({ ...ready, status: 'playing' }, 4)).toBe(false);
    expect(roomCanStart({ ...ready, members: [{ id: 'a', connected: true, ready: true }, { id: 'b', connected: false, ready: true }] }, 4)).toBe(false);
  });

  it('uses persisted room and match states for start eligibility when available', () => {
    const ready = { ...waitingRoom(), roomState: 'READY', matchState: 'CREATED', players: waitingRoom().players.map(player => ({ ...player, connected: true, ready: true })), members: waitingRoom().players.map(player => ({ ...player, connected: true, ready: true })) };
    expect(roomCanStart({ ...ready, status: 'playing' }, 4)).toBe(true);
    expect(roomCanStart({ ...ready, matchState: 'DEALING' }, 4)).toBe(false);
    expect(roomCanStart({ ...ready, roomState: 'IN_GAME' }, 4)).toBe(false);
    expect(roomCanStart({ ...ready, matchState: 'FINISHED' }, 4)).toBe(true);
  });

  it('fails closed on contradictory persisted phases for lobby operations', () => {
    const base = { ...waitingRoom(), players: waitingRoom().players.map(player => ({ ...player, connected: true })) };
    expect(setRoomMemberReady({ ...base, roomState: 'IN_GAME' }, 'b', true).ok).toBe(false);
    expect(closeWaitingRoom({ ...base, matchState: 'DEALING' }, 'a').ok).toBe(false);
    expect(kickWaitingMember({ ...base, roomState: 'POST_GAME' }, 'a', 'b').ok).toBe(false);
    expect(transferRoomHost({ ...base, roomState: 'CLOSED' }, 'a', 'b').ok).toBe(false);
    expect(transferRoomHost({ ...base, status: 'playing', roomState: 'IN_GAME', matchState: 'PLAYING' }, 'a', 'b').ok).toBe(false);
  });

  it('accepts game phases only when both compatibility and persisted models agree', () => {
    const playing = { ...waitingRoom(), status: 'playing' as const, roomState: 'IN_GAME', matchState: 'PLAYING' };
    expect(roomIsPlaying(playing)).toBe(true);
    expect(roomIsPlaying({ ...playing, matchState: 'DEALING' })).toBe(false);
    expect(roomIsPlaying({ ...playing, roomState: 'POST_GAME' })).toBe(false);
    expect(roomIsSamCheck({ ...playing, status: 'sam-check', matchState: 'DEALING' })).toBe(true);
    expect(roomIsSamCheck({ ...playing, status: 'sam-check', matchState: 'PLAYING' })).toBe(false);
    expect(roomIsFinished({ ...playing, status: 'finished', roomState: 'POST_GAME', matchState: 'FINISHED' })).toBe(true);
    expect(roomIsFinished({ ...playing, status: 'finished', matchState: 'PLAYING' })).toBe(false);
    expect(roomIsPlaying({ ...playing, roomState: undefined, matchState: undefined })).toBe(true);
  });
});
