// backend/room-manager.js
import { generateRoomCode } from './security.js';
import { config } from './config.js';

const rooms = new Map(); // code -> room

export class RoomManager {
  createRoom(hostGuest, options = {}) {
    let code;
    do {
      code = generateRoomCode();
    } while (rooms.has(code));

    const room = {
      code,
      name: options.name || `Room ${code}`,
      hostId: hostGuest.id,
      hostToken: hostGuest.token,
      isPublic: options.isPublic !== false,
      password: options.password || null,
      maxPlayers: Math.min(options.maxPlayers || 4, config.maxPlayersPerRoom),
      turnTimer: options.turnTimer || 30,
      chatEnabled: options.chatEnabled !== false,
      matchType: options.matchType || 'single', // 'single' or '500'
      targetScore: options.targetScore || 500,
      players: new Map(), // guestId -> { guest, ready, connected, score }
      spectators: new Set(),
      status: 'waiting',
      createdAt: Date.now(),
      lastActivity: Date.now(),
      game: null
    };

    rooms.set(code, room);
    this.addPlayer(room, hostGuest);
    return room;
  }

  getRoom(code) {
    return rooms.get(code?.toUpperCase());
  }

  addPlayer(room, guest) {
    if (room.players.size >= room.maxPlayers) return false;
    if (room.players.has(guest.id)) return true;
    room.players.set(guest.id, {
      guest,
      ready: false,
      connected: !!guest.socketId,
      score: 0
    });
    room.lastActivity = Date.now();
    return true;
  }

  removePlayer(room, guestId) {
    room.players.delete(guestId);
    room.spectators.delete(guestId);
    room.lastActivity = Date.now();
    if (room.players.size === 0) {
      rooms.delete(room.code);
      return true;
    }
    if (room.hostId === guestId) {
      const next = room.players.keys().next().value;
      if (next) {
        room.hostId = next;
        const p = room.players.get(next);
        room.hostToken = p.guest.token;
      }
    }
    return false;
  }

  kickPlayer(room, hostGuestId, targetId) {
    if (room.hostId !== hostGuestId) return false;
    if (!room.players.has(targetId)) return false;
    return this.removePlayer(room, targetId);
  }

  addSpectator(room, guest) {
    if (room.players.has(guest.id)) return false;
    room.spectators.add(guest.id);
    room.lastActivity = Date.now();
    return true;
  }

  setReady(room, guestId, ready) {
    const p = room.players.get(guestId);
    if (p) {
      p.ready = ready;
      room.lastActivity = Date.now();
    }
  }

  updateScore(room, guestId, score) {
    const p = room.players.get(guestId);
    if (p) p.score = score;
  }

  isMatchComplete(room) {
    if (room.matchType !== '500') return false;
    return Array.from(room.players.values()).some(p => (p.score || 0) >= room.targetScore);
  }

  getPublicRooms() {
    return Array.from(rooms.values())
      .filter(r => r.isPublic && r.status === 'waiting')
      .map(r => ({
        code: r.code,
        name: r.name,
        players: r.players.size,
        maxPlayers: r.maxPlayers,
        host: Array.from(r.players.values()).find(p => p.guest.id === r.hostId)?.guest.displayName || 'Host',
        status: r.status,
        matchType: r.matchType
      }));
  }

  cleanupInactive() {
    const now = Date.now();
    for (const [code, room] of rooms) {
      if (now - room.lastActivity > config.roomInactivityTimeout && room.status !== 'playing') {
        rooms.delete(code);
      }
    }
  }

  getRoomByPlayer(guestId) {
    for (const room of rooms.values()) {
      if (room.players.has(guestId) || room.spectators.has(guestId)) return room;
    }
    return null;
  }
}

export const roomManager = new RoomManager();