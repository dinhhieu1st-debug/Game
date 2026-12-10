export type RoomStatus = 'waiting' | 'starting' | 'playing' | 'sam-check' | 'finished' | 'closed';

export type RoomMember = {
  id: string;
  name?: string;
  connected?: boolean;
  ready?: boolean;
  [key: string]: unknown;
};

export type RoomLifecycleState = {
  status: RoomStatus;
  owner: string | null;
  players: RoomMember[];
  events: unknown[];
  [key: string]: unknown;
};

export function setRoomMemberReady<T extends RoomLifecycleState>(state: T, userId: string, ready: boolean) {
  if (state.status !== 'waiting') return { ok: false as const, error: 'Phòng không còn ở trạng thái chờ.' };
  if (!state.players.some(player => player.id === userId)) return { ok: false as const, error: 'Bạn không thuộc phòng này.' };
  return {
    ok: true as const,
    state: { ...state, players: state.players.map(player => player.id === userId ? { ...player, ready } : player) },
  };
}

export function leaveRoom<T extends RoomLifecycleState>(state: T, userId: string) {
  const memberIndex = state.players.findIndex(player => player.id === userId);
  if (memberIndex < 0) return { ok: true as const, alreadyLeft: true as const, state };
  if (['playing', 'sam-check', 'starting'].includes(state.status)) {
    return { ok: false as const, error: 'Không thể rời khi ván đang diễn ra; chính sách bỏ cuộc chưa được cấu hình.' };
  }

  const players = state.players.filter((_, index) => index !== memberIndex);
  const wasOwner = state.owner === userId;
  const successor = wasOwner ? players.find(player => player.connected) ?? players[0] : undefined;
  const events = wasOwner && successor
    ? [...state.events, { type: 'host-transfer', from: userId, to: successor.id, name: successor.name }]
    : [...state.events];

  return {
    ok: true as const,
    alreadyLeft: false as const,
    state: {
      ...state,
      players,
      owner: wasOwner ? successor?.id ?? null : state.owner,
      status: players.length === 0 ? 'closed' as const : state.status,
      events,
    },
  };
}

export function roomCanStart(state: RoomLifecycleState, maxPlayers: number) {
  return state.status === 'waiting'
    && state.players.length >= 2
    && state.players.length <= maxPlayers
    && new Set(state.players.map(player => player.id)).size === state.players.length
    && state.players.every(player => player.connected === true && player.ready === true);
}

export function closeWaitingRoom<T extends RoomLifecycleState>(state: T, userId: string) {
  if (state.owner !== userId) return { ok: false as const, error: 'Chỉ chủ phòng mới có thể đóng phòng.' };
  if (state.status !== 'waiting') return { ok: false as const, error: 'Chỉ có thể đóng phòng khi đang chờ.' };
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
  if (state.status === 'closed' || state.status === 'finished') return { ok: false as const, error: 'Phòng không còn hoạt động.' };
  const target = state.players.find(player => player.id === targetId);
  if (!target || targetId === ownerId) return { ok: false as const, error: 'Người nhận không hợp lệ.' };
  if (!target.connected) return { ok: false as const, error: 'Người nhận phải đang kết nối.' };
  return {
    ok: true as const,
    state: { ...state, owner: targetId, events: [...state.events, { type: 'host-transfer', from: ownerId, to: targetId, name: target.name }] },
  };
}

export function kickWaitingMember<T extends RoomLifecycleState>(state: T, ownerId: string, targetId: string) {
  if (state.owner !== ownerId) return { ok: false as const, error: 'Chỉ chủ phòng mới có thể loại người chơi.' };
  if (state.status !== 'waiting') return { ok: false as const, error: 'Chỉ có thể loại người chơi khi đang chờ.' };
  if (targetId === ownerId || !state.players.some(player => player.id === targetId)) return { ok: false as const, error: 'Người chơi không hợp lệ.' };
  return {
    ok: true as const,
    state: {
      ...state,
      players: state.players.filter(player => player.id !== targetId),
      kickedIds: [...new Set([...(state.kickedIds as string[] || []), targetId])],
      events: [...state.events, { type: 'member-kicked', by: ownerId, playerId: targetId }],
    },
  };
}
