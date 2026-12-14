import { roomPlayersReady } from './roomLifecycle';

export type RoomState = 'WAITING' | 'READY' | 'IN_GAME' | 'POST_GAME' | 'CLOSED' | 'EXPIRED';
export type MatchState = 'CREATED' | 'DEALING' | 'PLAYING' | 'PAUSED' | 'FINISHED' | 'ABORTED';
export type MemberState = 'JOINED' | 'READY' | 'DISCONNECTED' | 'LEFT' | 'FORFEITED' | 'KICKED';

type Player = { id: string; connected?: boolean; ready?: boolean; reconnectUntil?: number; forfeited?: boolean };
export type RoomModelState = {
  status: string;
  roomId?: string;
  matchId?: string | null;
  roomState?: RoomState;
  matchState?: MatchState;
  roomExpiresAt?: number;
  expiredAt?: number;
  players: Player[];
  members?: Player[];
  kickedIds?: string[];
  memberStates?: Record<string, MemberState>;
  [key: string]: unknown;
};

const roomTransitions: Record<RoomState, readonly RoomState[]> = {
  WAITING: ['WAITING', 'READY', 'IN_GAME', 'CLOSED', 'EXPIRED'],
  READY: ['READY', 'WAITING', 'IN_GAME', 'CLOSED', 'EXPIRED'],
  IN_GAME: ['IN_GAME', 'READY', 'POST_GAME', 'CLOSED'], // READY rollback is permitted only when MatchState also allows DEALING -> CREATED.
  POST_GAME: ['POST_GAME', 'WAITING', 'CLOSED', 'EXPIRED'],
  CLOSED: ['CLOSED', 'EXPIRED'],
  EXPIRED: ['EXPIRED'],
};
const matchTransitions: Record<MatchState, readonly MatchState[]> = {
  CREATED: ['CREATED', 'DEALING', 'ABORTED'],
  DEALING: ['CREATED', 'DEALING', 'PLAYING', 'FINISHED', 'ABORTED'],
  PLAYING: ['PLAYING', 'FINISHED', 'ABORTED'],
  PAUSED: ['PAUSED', 'DEALING', 'PLAYING', 'FINISHED', 'ABORTED'],
  FINISHED: ['FINISHED', 'DEALING', 'ABORTED'],
  ABORTED: ['ABORTED', 'DEALING'],
};
const memberTransitions: Record<MemberState, readonly MemberState[]> = {
  JOINED: ['JOINED', 'READY', 'DISCONNECTED', 'LEFT', 'FORFEITED', 'KICKED'],
  READY: ['READY', 'JOINED', 'DISCONNECTED', 'LEFT', 'FORFEITED', 'KICKED'],
  DISCONNECTED: ['DISCONNECTED', 'JOINED', 'READY', 'LEFT', 'FORFEITED', 'KICKED'],
  LEFT: ['LEFT', 'JOINED', 'READY'],
  FORFEITED: ['FORFEITED', 'LEFT', 'JOINED'],
  KICKED: ['KICKED'],
};

export function assertRoomStateTransition(previous: RoomModelState, next: RoomModelState): void {
  if (!previous.roomState || !previous.matchState) return; // Legacy snapshots are initialized by migration.
  const projected = reconcileRoomStateModels(previous, next);
  if (!roomTransitions[previous.roomState].includes(projected.roomState!)) {
    throw new Error(`Invalid room state transition: ${previous.roomState} -> ${projected.roomState}`);
  }
  if (!matchTransitions[previous.matchState].includes(projected.matchState!)) {
    throw new Error(`Invalid match state transition: ${previous.matchState} -> ${projected.matchState}`);
  }
  const ids = new Set([...Object.keys(previous.memberStates || {}), ...Object.keys(projected.memberStates || {})]);
  for (const id of ids) {
    const from = previous.memberStates?.[id], to = projected.memberStates?.[id];
    if (from && to && !memberTransitions[from].includes(to)) {
      throw new Error(`Invalid member state transition for ${id}: ${from} -> ${to}`);
    }
  }
}

function statusFromModels(state: RoomModelState): string {
  if (state.roomState === 'CLOSED') return 'closed';
  if (state.roomState === 'EXPIRED') return 'expired';
  if (state.roomState === 'POST_GAME' || state.matchState === 'FINISHED') return 'finished';
  if (state.matchState === 'PLAYING' || state.matchState === 'PAUSED') return 'playing';
  if (state.matchState === 'DEALING') return state.samDeadline ? 'sam-check' : state.startingAt ? 'starting' : 'sam-check';
  return 'waiting';
}

export function reconcileRoomStateModels(previous: RoomModelState | undefined, state: RoomModelState): RoomModelState {
  const projected = applyRoomStateModels(structuredClone(state));
  const explicitRoomChange = !!previous && !!state.roomState && state.roomState !== previous.roomState;
  const explicitMatchChange = !!previous && !!state.matchState && state.matchState !== previous.matchState;
  const explicitMemberChange = !!previous && !!state.memberStates && JSON.stringify(state.memberStates) !== JSON.stringify(previous.memberStates || {});

  if (explicitRoomChange) projected.roomState = state.roomState;
  if (explicitMatchChange) projected.matchState = state.matchState;
  if (explicitMemberChange) projected.memberStates = structuredClone(state.memberStates);

  if (explicitRoomChange || explicitMatchChange) projected.status = statusFromModels(projected);
  for (const player of projected.players) {
    (player as Player & { memberState?: MemberState }).memberState = projected.memberStates?.[String(player.id)];
  }
  for (const member of projected.members ?? projected.players) {
    (member as Player & { memberState?: MemberState }).memberState = projected.memberStates?.[String(member.id)];
  }
  return projected;
}

export function applyRoomStateModels<T extends RoomModelState>(state: T): T {
  const members = state.members ?? state.players;
  const allReady = roomPlayersReady(state as never, Number(state.maxPlayers ?? state.players.length));
  if (state.expiredAt || state.status === 'expired') state.roomState = 'EXPIRED';
  else if (state.status === 'closed') state.roomState = 'CLOSED';
  else if (state.status === 'finished') state.roomState = 'POST_GAME';
  else if (state.status === 'starting' || state.status === 'playing' || state.status === 'sam-check') state.roomState = 'IN_GAME';
  else if (allReady) state.roomState = 'READY';
  else state.roomState = 'WAITING';

  if (state.status === 'starting' || state.status === 'sam-check') state.matchState = 'DEALING';
  else if (state.status === 'playing') state.matchState = 'PLAYING';
  else if (state.status === 'finished') state.matchState = 'FINISHED';
  else if (state.status === 'closed' || state.status === 'expired') {
    state.matchState = state.results || state.roundWinner ? 'FINISHED' : state.matchId ? 'ABORTED' : 'CREATED';
  } else if (!state.matchId) state.matchState = 'CREATED';
  else if (!['FINISHED', 'ABORTED'].includes(state.matchState || '')) state.matchState = 'CREATED';

  const activeIds = new Set(members.map(member => String(member.id)));
  const players = new Map(state.players.map(player => [String(player.id), player]));
  const allIds = new Set([...Object.keys(state.memberStates || {}), ...players.keys(), ...activeIds, ...(state.kickedIds || []).map(String)]);
  const statuses: Record<string, MemberState> = { ...(state.memberStates || {}) };
  for (const id of allIds) {
    const player = players.get(id);
    const member = members.find(candidate => String(candidate.id) === id);
    if (state.kickedIds?.some(kickedId => String(kickedId) === id)) statuses[id] = 'KICKED';
    else if (player?.forfeited) statuses[id] = 'FORFEITED';
    else if (!activeIds.has(id)) statuses[id] = 'LEFT';
    else if (member && member.connected === false && typeof member.reconnectUntil === 'number') statuses[id] = 'DISCONNECTED';
    else if (member?.ready && member.connected) statuses[id] = 'READY';
    else statuses[id] = 'JOINED';
  }
  state.memberStates = statuses;
  for (const player of state.players) (player as Player & { memberState?: MemberState }).memberState = statuses[String(player.id)];
  for (const member of members) (member as Player & { memberState?: MemberState }).memberState = statuses[String(member.id)];
  return state;
}
