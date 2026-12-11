import { roomCanStart } from './roomLifecycle';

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

export function applyRoomStateModels<T extends RoomModelState>(state: T): T {
  const members = state.members ?? state.players;
  const allReady = roomCanStart(state as never, Number(state.maxPlayers ?? state.players.length));
  if (state.expiredAt || state.status === 'expired') state.roomState = 'EXPIRED';
  else if (state.status === 'closed') state.roomState = 'CLOSED';
  else if (state.status === 'finished') state.roomState = 'POST_GAME';
  else if (state.status === 'playing' || state.status === 'sam-check') state.roomState = 'IN_GAME';
  else if (state.status === 'starting' || allReady) state.roomState = 'READY';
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
