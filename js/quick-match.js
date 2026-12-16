// js/quick-match.js - Simple Quick Match (joins first available public waiting room or creates one)
import { connectGuest, getToken } from './socket.js';
import { listPublicRooms, joinRoom, createRoom } from './room-manager.js';

export async function quickMatch() {
  await connectGuest(localStorage.getItem('cardora_guest_name') || 'Guest', getToken());
  const rooms = await listPublicRooms();
  const available = (rooms || []).find(r => r.players < r.maxPlayers && r.status === 'waiting');
  if (available) {
    const res = await joinRoom(available.code);
    if (res.success) {
      window.location.href = `lobby.html?room=${available.code}`;
      return;
    }
  }
  // Create new public room
  const res = await createRoom({ name: 'Quick Match', isPublic: true });
  if (res.success) {
    window.location.href = `lobby.html?room=${res.room.code}`;
  } else {
    alert('Could not start Quick Match');
  }
}

// Attach to homepage if present
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.querySelector('a[href*="quick"], #quick-match');
  if (btn) {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      quickMatch();
    });
  }
});