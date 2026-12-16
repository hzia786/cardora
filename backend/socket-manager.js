// backend/socket-manager.js
import { guestManager } from './guest-manager.js';
import { roomManager } from './room-manager.js';
import { gameManager } from './game-manager.js';
import { validateDisplayName } from './security.js';

export function setupSocket(io) {
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Guest connect / reconnect
    socket.on('guest:connect', ({ token, displayName }) => {
      let guest;
      if (token) {
        guest = guestManager.getGuest(token);
        if (guest) {
          guestManager.updateSocket(token, socket.id);
        }
      }
      if (!guest) {
        guest = guestManager.createGuest(displayName, socket.id);
      }
      socket.guestToken = guest.token;
      socket.emit('guest:connected', {
        token: guest.token,
        id: guest.id,
        displayName: guest.displayName,
        avatarColor: guest.avatarColor
      });

      // Rejoin room if any
      const room = roomManager.getRoomByPlayer(guest.id);
      if (room) {
        socket.join(room.code);
        const p = room.players.get(guest.id);
        if (p) p.connected = true;
        socket.emit('room:state', serializeRoom(room, guest.id));
        if (room.status === 'playing') {
          socket.emit('game:state', {
            public: gameManager.getPublicState(room),
            private: gameManager.getPrivateState(room, guest.id)
          });
        }
      }
    });

    socket.on('guest:update-name', ({ name }) => {
      if (!socket.guestToken) return;
      if (guestManager.updateName(socket.guestToken, name)) {
        const guest = guestManager.getGuest(socket.guestToken);
        socket.emit('guest:updated', { displayName: guest.displayName });
        // broadcast to room if in one
        const room = roomManager.getRoomByPlayer(guest.id);
        if (room) {
          io.to(room.code).emit('room:state', serializeRoom(room));
        }
      }
    });

    // Room create
    socket.on('room:create', (options, cb) => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest) return cb?.({ error: 'Not authenticated' });
      const room = roomManager.createRoom(guest, options);
      socket.join(room.code);
      cb?.({ success: true, room: serializeRoom(room, guest.id) });
      io.emit('rooms:update', roomManager.getPublicRooms());
    });

    // Room join
    socket.on('room:join', ({ code, password }, cb) => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest) return cb?.({ error: 'Not authenticated' });
      const room = roomManager.getRoom(code);
      if (!room) return cb?.({ error: 'Room not found' });
      if (room.password && room.password !== password) return cb?.({ error: 'Invalid password' });
      if (room.status !== 'waiting') return cb?.({ error: 'Game already started' });
      if (!roomManager.addPlayer(room, guest)) return cb?.({ error: 'Room full' });

      socket.join(room.code);
      const p = room.players.get(guest.id);
      if (p) p.connected = true;
      io.to(room.code).emit('room:state', serializeRoom(room));
      cb?.({ success: true, room: serializeRoom(room, guest.id) });
      io.emit('rooms:update', roomManager.getPublicRooms());
    });

    socket.on('room:leave', () => {
      leaveRoom(socket, io);
    });

    socket.on('room:ready', ({ ready }) => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest) return;
      const room = roomManager.getRoomByPlayer(guest.id);
      if (!room || room.status !== 'waiting') return;
      roomManager.setReady(room, guest.id, !!ready);
      io.to(room.code).emit('room:state', serializeRoom(room));
    });

    socket.on('room:start', () => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest) return;
      const room = roomManager.getRoomByPlayer(guest.id);
      if (!room || room.hostId !== guest.id || room.status !== 'waiting') return;
      const allReady = Array.from(room.players.values()).every(p => p.ready) || room.players.size >= 2;
      if (room.players.size < 2) return;

      const result = gameManager.startGame(room);
      if (result.success) {
        io.to(room.code).emit('room:state', serializeRoom(room));
        // Send private hands
        for (const [guestId, p] of room.players) {
          const sock = io.sockets.sockets.get(p.guest.socketId);
          if (sock) {
            sock.emit('game:started', {
              public: gameManager.getPublicState(room),
              private: gameManager.getPrivateState(room, guestId)
            });
          }
        }
      }
    });

    // Game actions
    socket.on('game:play-card', ({ cardIndex, chosenColor }, cb) => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest) return cb?.({ error: 'Not authenticated' });
      const room = roomManager.getRoomByPlayer(guest.id);
      if (!room) return cb?.({ error: 'Not in room' });

      const result = gameManager.playCard(room, guest.id, cardIndex, chosenColor);
      if (result.error) return cb?.(result);

      io.to(room.code).emit('game:update', {
        public: result.publicState,
        action: 'play'
      });
      // Update private hands for all
      for (const [gId, p] of room.players) {
        const sock = io.sockets.sockets.get(p.guest.socketId);
        if (sock) {
          sock.emit('game:private', gameManager.getPrivateState(room, gId));
        }
      }
      if (result.winner !== undefined) {
        io.to(room.code).emit('game:finished', { winner: result.winner, public: result.publicState });
      }
      cb?.({ success: true });
    });

    socket.on('game:draw-card', (data, cb) => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest) return cb?.({ error: 'Not authenticated' });
      const room = roomManager.getRoomByPlayer(guest.id);
      if (!room) return cb?.({ error: 'Not in room' });

      const result = gameManager.drawCard(room, guest.id);
      if (result.error) return cb?.(result);

      io.to(room.code).emit('game:update', {
        public: result.publicState,
        action: 'draw'
      });
      for (const [gId, p] of room.players) {
        const sock = io.sockets.sockets.get(p.guest.socketId);
        if (sock) {
          sock.emit('game:private', gameManager.getPrivateState(room, gId));
        }
      }
      cb?.({ success: true, drawn: result.drawn });
    });

    socket.on('game:challenge', (data, cb) => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest) return cb?.({ error: 'Not authenticated' });
      const room = roomManager.getRoomByPlayer(guest.id);
      if (!room || !room.game) return cb?.({ error: 'No game' });
      const idx = room.game.playerMap.get(guest.id);
      const result = room.game.instance.challengeWild4(idx);
      io.to(room.code).emit('game:update', { public: gameManager.getPublicState(room), action: 'challenge', result });
      for (const [gId, p] of room.players) {
        const sock = io.sockets.sockets.get(p.guest.socketId);
        if (sock) sock.emit('game:private', gameManager.getPrivateState(room, gId));
      }
      cb?.(result);
    });

    socket.on('room:kick', ({ targetId }) => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest) return;
      const room = roomManager.getRoomByPlayer(guest.id);
      if (!room) return;
      if (roomManager.kickPlayer(room, guest.id, targetId)) {
        io.to(room.code).emit('room:state', serializeRoom(room));
        io.emit('rooms:update', roomManager.getPublicRooms());
      }
    });

    socket.on('room:spectate', ({ code }, cb) => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest) return cb?.({ error: 'Not authenticated' });
      const room = roomManager.getRoom(code);
      if (!room) return cb?.({ error: 'Room not found' });
      if (roomManager.addSpectator(room, guest)) {
        socket.join(room.code);
        cb?.({ success: true, room: serializeRoom(room, guest.id) });
      } else {
        cb?.({ error: 'Cannot spectate' });
      }
    });

    // Chat
    socket.on('chat:message', ({ text }) => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (!guest || !text || text.length > 200) return;
      const room = roomManager.getRoomByPlayer(guest.id);
      if (!room || !room.chatEnabled) return;
      const msg = {
        from: guest.displayName,
        text: text.trim(),
        time: Date.now()
      };
      io.to(room.code).emit('chat:message', msg);
    });

    // Public rooms list
    socket.on('rooms:list', (cb) => {
      cb?.(roomManager.getPublicRooms());
    });

    socket.on('disconnect', () => {
      const guest = guestManager.getGuestBySocket(socket.id);
      if (guest) {
        const room = roomManager.getRoomByPlayer(guest.id);
        if (room) {
          const p = room.players.get(guest.id);
          if (p) p.connected = false;
          io.to(room.code).emit('player:disconnected', { guestId: guest.id });
          io.to(room.code).emit('room:state', serializeRoom(room));
        }
      }
      guestManager.disconnect(socket.id);
      console.log('Client disconnected:', socket.id);
    });
  });

  // Periodic cleanup
  setInterval(() => {
    roomManager.cleanupInactive();
    guestManager.cleanupInactive();
  }, 5 * 60 * 1000);
}

function serializeRoom(room, forGuestId) {
  return {
    code: room.code,
    name: room.name,
    isPublic: room.isPublic,
    maxPlayers: room.maxPlayers,
    status: room.status,
    hostId: room.hostId,
    chatEnabled: room.chatEnabled,
    players: Array.from(room.players.entries()).map(([id, p]) => ({
      id,
      displayName: p.guest.displayName,
      avatarColor: p.guest.avatarColor,
      ready: p.ready,
      connected: p.connected,
      isHost: id === room.hostId,
      isYou: id === forGuestId
    }))
  };
}

function leaveRoom(socket, io) {
  const guest = guestManager.getGuestBySocket(socket.id);
  if (!guest) return;
  const room = roomManager.getRoomByPlayer(guest.id);
  if (!room) return;
  const deleted = roomManager.removePlayer(room, guest.id);
  socket.leave(room.code);
  if (!deleted) {
    io.to(room.code).emit('room:state', serializeRoom(room));
  }
  io.emit('rooms:update', roomManager.getPublicRooms());
}