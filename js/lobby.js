// js/lobby.js
import { connectGuest, getToken } from './socket.js';
import { createRoom, joinRoom, setReady, startGame, leaveRoom, sendChat, onRoomState, onChat, kickPlayer } from './room-manager.js';

const params = new URLSearchParams(window.location.search);
const roomCode = params.get('room');
const createMode = params.get('create') === '1';

let currentRoom = null;
let myId = null;
let isReady = false;

async function init() {
  const storedName = localStorage.getItem('cardora_guest_name') || 'Guest';
  const guest = await connectGuest(storedName, getToken());
  myId = guest.id;
  document.getElementById('display-name').textContent = guest.displayName;
  document.getElementById('guest-avatar').style.background = guest.avatarColor || '#1e88e5';
  document.getElementById('guest-avatar').textContent = guest.displayName.charAt(0);

  onRoomState(renderRoom);
  onChat(addChatMessage);

  if (createMode) {
    const res = await createRoom({ name: 'My Room', isPublic: true });
    if (res.success) {
      history.replaceState(null, '', `?room=${res.room.code}`);
      renderRoom(res.room);
    }
  } else if (roomCode) {
    const res = await joinRoom(roomCode);
    if (res.error) {
      alert(res.error);
      window.location.href = 'index.html';
    }
  }
}

function renderRoom(room) {
  currentRoom = room;
  document.getElementById('room-name').textContent = room.name;
  document.getElementById('room-code').textContent = room.code;

  const list = document.getElementById('players-list');
  list.innerHTML = '';
  room.players.forEach(p => {
    const el = document.createElement('div');
    el.className = `player-card ${p.ready ? 'ready' : ''} ${p.isHost ? 'host' : ''}`;
    el.innerHTML = `
      <div class="avatar" style="background:${p.avatarColor || '#666'}; margin:0 auto 0.5rem">${p.displayName.charAt(0)}</div>
      <div>${p.displayName}</div>
      <small>${p.connected ? 'Online' : 'Offline'} ${p.ready ? '• Ready' : ''} ${p.score ? '• ' + p.score + ' pts' : ''}</small>
      ${isHost && !p.isYou ? `<button class="btn" style="margin-top:0.5rem;font-size:0.8rem" onclick="kick('${p.id}')">Kick</button>` : ''}
    `;
    list.appendChild(el);
  });

  const startBtn = document.getElementById('start-btn');
  const isHost = room.players.some(p => p.isYou && p.isHost);
  startBtn.style.display = isHost && room.status === 'waiting' ? 'inline-block' : 'none';

  if (room.status === 'playing') {
    window.location.href = `game.html?room=${room.code}`;
  }
}

function addChatMessage(msg) {
  const box = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.textContent = `${msg.from}: ${msg.text}`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

window.kick = (id) => kickPlayer(id);

document.getElementById('ready-btn').onclick = () => {
  isReady = !isReady;
  setReady(isReady);
  document.getElementById('ready-btn').textContent = isReady ? 'Unready' : 'Ready';
};

document.getElementById('start-btn').onclick = () => startGame();

document.getElementById('leave-btn').onclick = () => {
  leaveRoom();
  window.location.href = 'index.html';
};

document.getElementById('copy-link').onclick = () => {
  const url = `${window.location.origin}${window.location.pathname}?room=${currentRoom?.code}`;
  navigator.clipboard.writeText(url);
  alert('Invite link copied!');
};

document.getElementById('chat-input').addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && e.target.value.trim()) {
    sendChat(e.target.value);
    e.target.value = '';
  }
});

document.addEventListener('DOMContentLoaded', init);