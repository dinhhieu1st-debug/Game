import { orderedSeats } from './seats';

export type RoomStatus = 'waiting' | 'starting' | 'playing' | 'sam-check' | 'finished' | 'closed';

export type RoomMember = {
  id: string;
  name?: string;
  connected?: boolean;
  ready?: boolean;
  reconnectUntil?: number;
  [key: string]: unknown;
};

export const ROOM_RECONNECT_GRACE_MS = 60_000;

// Legacy snapshots contain only status; model-aware snapshots must agree with a lobby phase.
function roomIsWaiting(state: RoomLifecycleState) {
  return state.status === 'waiting'
    && (!state.roomState || ['WAITING', 'READY'].includes(state.roomState))
    && (!state.matchState || ['CREATED', 'FINISHED'].includes(state.matchState));
}

export function roomIsPlaying(state: RoomLifecycleState) {
  return state.status === 'playing'
    && (!state.roomState || state.roomState === 'IN_GAME')
    && (!state.matchState || state.matchState === 'PLAYING');
}

export function roomIsSamCheck(state: RoomLifecycleState) {
  return state.status === 'sam-check'
    && (!state.roomState || state.roomState === 'IN_GAME')
    && (!state.matchState || state.matchState === 'DEALING');
}

export function roomIsFinished(state: RoomLifecycleState) {
  return state.status === 'finished'
    && (!state.roomState || state.roomState === 'POST_GAME')
    && (!state.matchState || state.matchState === 'FINISHED');
}

export function markRoomMemberDisconnected<T extends RoomLifecycleState>(state: T, userId: string, now = Date.now()) {
  const members = state.members ?? state.players;
  const member = members.find(candidate => candidate.id === userId);
  if (!member || (member.connected === false && typeof member.reconnectUntil === 'number')) return { ok: false as const, state };
  const reconnectUntil = now + ROOM_RECONNECT_GRACE_MS;
  return {
    ok: true as const,
    state: {
      ...state,
      players: state.players.map(player => player.id === userId ? { ...player, connected: false, reconnectUntil } : player),
      members: members.map(candidate => candidate.id === userId ? { ...candidate, connected: false, reconnectUntil } : candidate),
      memberStates: { ...(state.memberStates || {}), [userId]: 'DISCONNECTED' },
      events: [...state.events, { type: 'member-disconnected', playerId: userId, reconnectUntil }],
    },
  };
}

export function restoreRoomMemberConnection<T extends RoomLifecycleState>(state: T, userId: string) {
  const members = state.members ?? state.players;
  if (!members.some(member => member.id === userId)) return { ok: false as const, state };
  const wasRecovering = members.some(member => member.id === userId && typeof member.reconnectUntil === 'number');
  const restore = (member: RoomMember) => {
    if (member.id !== userId) return member;
    const { reconnectUntil: _reconnectUntil, ...rest } = member;
    return { ...rest, connected: true };
  };
  return {
    ok: true as const,
    state: {
      ...state,
      players: state.players.map(restore),
      members: members.map(restore),
      memberStates: { ...(state.memberStates || {}), [userId]: members.find(member => member.id === userId)?.ready ? 'READY' : 'JOINED' },
      events: wasRecovering ? [...state.events, { type: 'member-reconnected', playerId: userId }] : state.events,
    },
  };
}

export function expireDisconnectedMembers<T extends RoomLifecycleState>(state: T, now = Date.now()) {
  if (state.status === 'closed') return { state, expiredIds: [] as string[] };
  const expiredIds = (state.members ?? state.players)
    .filter(member => member.connected === false && typeof member.reconnectUntil === 'number' && member.reconnectUntil <= now)
    .map(member => member.id);
  let next = state;
  const removed: string[] = [];
  for (const userId of expiredIds) {
    if (!(next.members ?? next.players).some(member => member.id === userId)) continue;
    const result = leaveRoom(next, userId);
    if (!result.ok || result.alreadyLeft) continue;
    next = result.state;
    next.events = [...next.events, { type: 'disconnect-grace-expired', playerId: userId }];
    removed.push(userId);
  }
  return { state: next, expiredIds: removed };
}

export type RoomLifecycleState = {
  status: RoomStatus;
  roomState?: string;
  matchState?: string;
  memberStates?: Record<string, string>;
  owner: string | null;
  players: RoomMember[];
  members?: RoomMember[];
  events: unknown[];
  [key: string]: unknown;
};

export function setRoomMemberReady<T extends RoomLifecycleState>(state: T, userId: string, ready: boolean) {
  if (!roomIsWaiting(state)) return { ok: false as const, error: 'Room is not waiting.' };
  const members = state.members ?? state.players;
  if (!members.some(member => member.id === userId)) return { ok: false as const, error: 'You are not a room member.' };
  return { ok: true as const, state: { ...state, players: state.players.map(player => player.id === userId ? { ...player, ready } : player), members: members.map(member => member.id === userId ? { ...member, ready } : member), memberStates: { ...(state.memberStates || {}), [userId]: ready ? 'READY' : 'JOINED' } } };
}

export function leaveRoom<T extends RoomLifecycleState>(state: T, userId: string) {
  const members = state.members ?? state.players;
  const memberIndex = members.findIndex(member => member.id === userId);
  if (memberIndex < 0) return { ok: true as const, alreadyLeft: true as const, state };
  const remainingMembers = members.filter((_, index) => index !== memberIndex);
  const wasOwner = state.owner === userId;
  const orderedMembers = orderedSeats(remainingMembers);
  const successor = wasOwner ? orderedMembers.find(member => member.connected) ?? orderedMembers[0] : undefined;
  const active = ['playing', 'sam-check', 'starting'].includes(state.status);
  const players = active || state.status !== 'waiting'
    ? state.players.map(player => player.id === userId && active ? { ...player, forfeited: true, connected: false, ready: false } : player)
    : state.players.filter(player => player.id !== userId);
  const events = [...state.events];
  if (active) events.push({ type: 'forfeit', playerId: userId, name: state.players.find(player => player.id === userId)?.name, policy: 'game-timeout-actions' });
  if (wasOwner && successor) events.push({ type: 'host-transfer', from: userId, to: successor.id, name: successor.name });
  if (!active && state.status === 'waiting' && remainingMembers.length === 0) events.push({ type: 'room-closed', by: userId, reason: 'empty' });
  return {
    ok: true as const,
    alreadyLeft: false as const,
    state: {
      ...state,
      players,
      members: remainingMembers,
      memberStates: { ...(state.memberStates || {}), [userId]: active ? 'FORFEITED' : 'LEFT' },
      owner: wasOwner ? successor?.id ?? null : state.owner,
      status: !active && state.status === 'waiting' && remainingMembers.length === 0 ? 'closed' as const : state.status,
      events,
    },
  };
}

export function roomCanStart(state: RoomLifecycleState, maxPlayers: number) {
  const roomReady = state.roomState ? state.roomState === 'READY' : state.status === 'waiting';
  const matchReady = state.matchState ? ['CREATED', 'FINISHED'].includes(String(state.matchState)) : true;
  return roomReady
    && matchReady
    && roomPlayersReady(state, maxPlayers);
}

export function roomPlayersReady(state: RoomLifecycleState, maxPlayers: number) {
  const members = state.members ?? state.players;
  return state.players.length >= 2
    && state.players.length <= maxPlayers
    && new Set(state.players.map(player => player.id)).size === state.players.length
    && members.length === state.players.length
    && state.players.every(player => {
      const member = members.find(candidate => candidate.id === player.id);
      return player.connected === true && player.ready === true && member?.connected === true && member.ready === true;
    });
}

export function closeWaitingRoom<T extends RoomLifecycleState>(state: T, userId: string) {
  if (state.owner !== userId) return { ok: false as const, error: 'Chỉ chủ phòng mới có thể đóng phòng.' };
  if (!roomIsWaiting(state) && state.status !== 'finished') return { ok: false as const, error: 'Only the owner can close a waiting or completed room.' };
  return {
    ok: true as const,
    state: {
      ...state,
      status: 'closed' as const,
      owner: null,
      events: [...state.events, { type: 'room-closed', by: userId }],
    },
  };
}

export function transferRoomHost<T extends RoomLifecycleState>(state: T, ownerId: string, targetId: string) {
  if (state.owner !== ownerId) return { ok: false as const, error: 'Chỉ chủ phòng mới có thể chuyển quyền.' };
  if (!roomIsWaiting(state)) return { ok: false as const, error: 'Chỉ có thể chuyển chủ phòng khi đang chờ.' };
  const target = (state.members ?? state.players).find(player => player.id === targetId);
  if (!target || targetId === ownerId) return { ok: false as const, error: 'Người nhận không hợp lệ.' };
  if (!target.connected) return { ok: false as const, error: 'Người nhận phải đang kết nối.' };
  return {
    ok: true as const,
    state: { ...state, owner: targetId, events: [...state.events, { type: 'host-transfer', from: ownerId, to: targetId, name: target.name }] },
  };
}

export function kickWaitingMember<T extends RoomLifecycleState>(state: T, ownerId: string, targetId: string) {
  if (state.owner !== ownerId) return { ok: false as const, error: 'Chỉ chủ phòng mới có thể loại người chơi.' };
  if (!roomIsWaiting(state)) return { ok: false as const, error: 'Chỉ có thể loại người chơi khi đang chờ.' };
  if (targetId === ownerId || !state.players.some(player => player.id === targetId)) return { ok: false as const, error: 'Người chơi không hợp lệ.' };
  return {
    ok: true as const,
    state: {
      ...state,
      players: state.players.filter(player => player.id !== targetId),
      members: (state.members ?? state.players).filter(member => member.id !== targetId),
      kickedIds: [...new Set([...(state.kickedIds as string[] || []), targetId])],
      memberStates: { ...(state.memberStates || {}), [targetId]: 'KICKED' },
      events: [...state.events, { type: 'member-kicked', by: ownerId, playerId: targetId }],
    },
  };
}
