// Unified Room Backend Adapters — connects Card GameRoom (/api/rooms), 24 Duel/Hub games (/api/duels/*), and Chess (/api/chess/*).
// Never fabricates fake rooms or fake player counts; every record comes from live backend APIs.
import { GAME_CATALOG, GAME_BY_ID } from '../game-catalog.js';

export const ONLINE_ROOM_GAMES = GAME_CATALOG.filter(
  g => g.supportsOnline && g.engineType !== 'taixiu'
);

const DUEL_POPULAR_POLL = ['xiangqi', 'caro', 'quan', 'domino', 'poker', 'masoi', 'bia', 'bowling', 'typhu', 'cangua'];

export async function listAllOpenRooms(gameFilter = 'all') {
  const rooms = [];
  const errors = [];

  // 1. Card rooms (Sâm Bắc, Tiến Lên Miền Nam)
  if (gameFilter === 'all' || gameFilter === 'sam' || gameFilter === 'tienlen') {
    try {
      const res = await fetch('/api/rooms', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json();
        for (const r of (data.rooms || [])) {
          const gid = r.gameType === 'tienlen' ? 'tienlen' : 'sam';
          if (gameFilter !== 'all' && gid !== gameFilter) continue;
          const meta = GAME_BY_ID[gid];
          rooms.push({
            roomId: r.roomId,
            roomCode: r.roomId,
            gameId: gid,
            gameName: meta?.displayName || r.gameType,
            roomName: r.name || meta?.displayName || 'Phòng bài',
            hostName: r.ownerName || '',
            playerCount: Number(r.playerCount || 1),
            maxPlayers: Number(r.maxPlayers || meta?.maxPlayers || 4),
            privacy: r.visibility === 'private' ? 'private' : 'public',
            status: r.status || 'waiting',
            backend: 'card'
          });
        }
      }
    } catch {
      errors.push('Không tải được danh sách phòng bài.');
    }
  }

  // 2. Duel / Hub rooms (24 games)
  const duelIds = gameFilter === 'all'
    ? DUEL_POPULAR_POLL
    : (GAME_BY_ID[gameFilter]?.engineType === 'duel' ? [gameFilter] : []);

  if (duelIds.length) {
    const settled = await Promise.allSettled(
      duelIds.map(async gid => {
        const res = await fetch(`/api/duels/open?game=${encodeURIComponent(gid)}`, { credentials: 'same-origin' });
        if (!res.ok) return [];
        const rows = await res.json();
        const meta = GAME_BY_ID[gid];
        return (Array.isArray(rows) ? rows : []).map(r => ({
          roomId: r.code,
          roomCode: r.code,
          gameId: gid,
          gameName: meta?.displayName || gid,
          roomName: `Phòng của ${r.username || 'Người chơi'}`,
          hostName: r.username || '',
          playerCount: Number(r.players || 1),
          maxPlayers: meta?.maxPlayers || 2,
          privacy: 'public',
          status: 'waiting',
          backend: 'duel'
        }));
      })
    );
    for (const s of settled) {
      if (s.status === 'fulfilled') rooms.push(...s.value);
    }
  }

  return { rooms, errors };
}

export async function createUnifiedRoom({ gameId, roomName, maxPlayers, visibility = 'public', stake = 0, boardSize = 15 }) {
  const game = GAME_BY_ID[gameId];
  if (!game || !game.supportsOnline) {
    throw new Error('Trò chơi này không hỗ trợ tạo phòng online.');
  }

  if (game.engineType === 'card') {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: (roomName || '').trim() || `Bàn ${game.displayName}`,
        gameType: gameId,
        maxPlayers: Math.min(game.maxPlayers, Math.max(game.minPlayers, Number(maxPlayers) || 4)),
        visibility: visibility === 'private' ? 'private' : 'public',
        stake: Number(stake) || 0
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Không thể tạo phòng.');
    window.enterCardLobby?.(data.room);
    return { backend: 'card', roomCode: data.room?.roomId };
  }

  if (game.engineType === 'duel') {
    const ok = await window.openDuelAndCreate?.(gameId, {
      size: Number(boardSize) || 15,
      public: visibility === 'public'
    });
    if (!ok) throw new Error('Không thể tạo phòng lúc này. Vui lòng thử lại.');
    return { backend: 'duel' };
  }

  if (game.engineType === 'chess') {
    document.querySelector('.tab[data-view="chess"]')?.click();
    setTimeout(() => {
      document.querySelector('#chessView [data-c="tab:create"]')?.click();
    }, 150);
    return { backend: 'chess' };
  }

  throw new Error('Chế độ phòng chưa hỗ trợ cho trò chơi này.');
}

export async function joinUnifiedRoom(rawCode, backendHint = null) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) throw new Error('Vui lòng nhập mã phòng.');

  const isDuelCode = backendHint === 'duel' || /^[A-F0-9]{12}$/.test(code);
  if (isDuelCode) {
    if (!/^[A-F0-9]{12}$/.test(code)) throw new Error('Mã phòng đối kháng cần đúng 12 ký tự HEX (0–9, A–F).');
    window.dispatchEvent(new CustomEvent('join-duel', { detail: code }));
    return { backend: 'duel', roomCode: code };
  }

  if (!/^[A-Z0-9]{6,12}$/.test(code)) {
    throw new Error('Mã phòng không hợp lệ (6–12 ký tự chữ hoặc số).');
  }
  if (typeof window.joinCardRoomByCode === 'function') {
    await window.joinCardRoomByCode(code);
    return { backend: 'card', roomCode: code };
  }
  throw new Error('Không thể kết nối vào phòng lúc này.');
}
