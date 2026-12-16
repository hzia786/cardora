// js/rooms.js
import { connectGuest, getToken } from './socket.js';
import { listPublicRooms, joinRoom, onRoomsUpdate } from './room-manager.js';

async function init() {
  const name = localStorage.getItem('cardora_guest_name') || 'Guest';
  await connectGuest(name, getToken());

  async function loadRooms() {
    const rooms = await listPublicRooms();
    render(rooms);
  }

  onRoomsUpdate(render);
  loadRooms();
  document.getElementById('refresh-btn').onclick = loadRooms;
}

function render(rooms) {
  const list = document.getElementById('rooms-list');
  if (!rooms || rooms.length === 0) {
    list.innerHTML = '<p>No public rooms available. Create one!</p>';
    return;
  }
  list.innerHTML = rooms.map(r => `
    <div class="room-item">
      <div>
        <strong>${r.name}</strong><br>
        <small>${r.players}/${r.maxPlayers} players • Host: ${r.host}</small>
      </div>
      <button class="btn btn-primary" onclick="join('${r.code}')">Join</button>
    </div>
  `).join('');
}

window.join = async (code) => {
  const res = await joinRoom(code);
  if (res.success) {
    window.location.href = `lobby.html?room=${code}`;
  } else {
    alert(res.error || 'Failed to join');
  }
};

document.addEventListener('DOMContentLoaded', init);