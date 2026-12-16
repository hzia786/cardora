// backend/guest-manager.js
import { generateSecureToken, validateDisplayName } from './security.js';

const guests = new Map(); // token -> guest
const socketToToken = new Map(); // socket.id -> token

export class GuestManager {
  createGuest(displayName, socketId) {
    const token = generateSecureToken();
    const guest = {
      id: token.slice(0, 16),
      token,
      displayName: validateDisplayName(displayName) ? displayName.trim() : `Guest${Math.floor(Math.random()*1000)}`,
      avatarColor: '#1e88e5',
      socketId,
      createdAt: Date.now(),
      lastSeen: Date.now()
    };
    guests.set(token, guest);
    if (socketId) socketToToken.set(socketId, token);
    return guest;
  }

  getGuest(token) {
    return guests.get(token);
  }

  getGuestBySocket(socketId) {
    const token = socketToToken.get(socketId);
    return token ? guests.get(token) : null;
  }

  updateSocket(token, socketId) {
    const guest = guests.get(token);
    if (guest) {
      if (guest.socketId) socketToToken.delete(guest.socketId);
      guest.socketId = socketId;
      guest.lastSeen = Date.now();
      socketToToken.set(socketId, token);
    }
  }

  updateName(token, newName) {
    const guest = guests.get(token);
    if (guest && validateDisplayName(newName)) {
      guest.displayName = newName.trim();
      return true;
    }
    return false;
  }

  disconnect(socketId) {
    const token = socketToToken.get(socketId);
    if (token) {
      const guest = guests.get(token);
      if (guest) {
        guest.socketId = null;
        guest.lastSeen = Date.now();
      }
      socketToToken.delete(socketId);
    }
  }

  cleanupInactive(maxAgeMs = 24 * 60 * 60 * 1000) {
    const now = Date.now();
    for (const [token, guest] of guests) {
      if (!guest.socketId && now - guest.lastSeen > maxAgeMs) {
        guests.delete(token);
      }
    }
  }
}

export const guestManager = new GuestManager();