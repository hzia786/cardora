// js/game-client.js
import { connectGuest, getToken, emit } from './socket.js';
import { playCard, drawCard, sendChat, onGameStarted, onGameUpdate, onGamePrivate, onChat } from './room-manager.js';
import { getCardDisplay } from '../game-engine/deck.js';
import { playSound, initSounds, setSoundEnabled } from './sound.js';

const params = new URLSearchParams(window.location.search);
const roomCode = params.get('room');

let myIndex = -1;
let myHand = [];
let currentState = null;

async function init() {
  const name = localStorage.getItem('cardora_guest_name') || 'Guest';
  await connectGuest(name, getToken());

  initSounds();
  setSoundEnabled(localStorage.getItem('cardora_sound') !== 'off');

  onGameStarted(data => {
    currentState = data.public;
    myHand = data.private.hand;
    myIndex = data.private.playerIndex;
    playSound('turn');
    render();
  });

  onGameUpdate(data => {
    currentState = data.public;
    render();
  });

  onGamePrivate(data => {
    if (data) {
      myHand = data.hand;
      myIndex = data.playerIndex;
      render();
    }
  });

  onChat(msg => {
    console.log('Chat:', msg);
  });

  document.getElementById('uno-btn').onclick = () => {
    playSound('uno');
    // TODO: emit game:call-uno when full penalty logic is added
  };

  // Challenge button (shown when applicable)
  const challengeBtn = document.createElement('button');
  challengeBtn.id = 'challenge-btn';
  challengeBtn.className = 'btn btn-secondary';
  challengeBtn.textContent = 'Challenge +4';
  challengeBtn.style.display = 'none';
  challengeBtn.onclick = async () => {
    const res = await new Promise(r => emit('game:challenge', {}, r));
    if (res.message) alert(res.message);
    playSound('challenge');
    challengeBtn.style.display = 'none';
  };
  document.querySelector('.controls').appendChild(challengeBtn);

  document.getElementById('chat-input')?.addEventListener('keypress', e => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      sendChat(e.target.value);
      e.target.value = '';
    }
  });

  if (!roomCode) {
    document.getElementById('status').textContent = 'No room specified';
  }
}

function render() {
  if (!currentState) return;
  const status = document.getElementById('status');
  status.textContent = currentState.currentPlayer === myIndex 
    ? 'Your turn!' 
    : `Waiting for player ${currentState.currentPlayer}`;
  status.setAttribute('aria-live', 'polite');

  const opp = document.getElementById('opponents');
  opp.innerHTML = currentState.players.map(p => 
    `<div class="opp ${p.index === currentState.currentPlayer ? 'active' : ''}" role="status">
      ${p.name} (${p.cardCount} cards) ${p.connected ? '' : '(offline)'}
    </div>`
  ).join('');

  const top = currentState.topCard;
  const discard = document.getElementById('discard');
  discard.innerHTML = top 
    ? `<div class="card ${top.color || 'black'}" aria-label="Discard pile: ${getCardDisplay(top)}">${getCardDisplay(top)}</div>` 
    : '';

  document.getElementById('current-color').textContent = `Active color: ${currentState.currentColor || '?'}`;
  document.getElementById('direction').textContent = currentState.direction === 1 ? 'Clockwise' : 'Counter-clockwise';

  const handEl = document.getElementById('my-hand');
  handEl.innerHTML = '';
  handEl.setAttribute('role', 'list');
  myHand.forEach((card, idx) => {
    const el = document.createElement('div');
    el.className = `card ${card.color || 'black'}`;
    el.textContent = getCardDisplay(card);
    el.setAttribute('role', 'listitem');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', `Play ${getCardDisplay(card)}`);
    el.onclick = () => tryPlay(idx, card);
    el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') tryPlay(idx, card); };
    handEl.appendChild(el);
  });
}

async function tryPlay(idx, card) {
  let color = null;
  if (card.type === 'wild') {
    color = prompt('Choose color (red, blue, green, yellow):') || 'red';
  }
  const res = await playCard(idx, color);
  if (res.error) {
    alert(res.error);
  } else {
    playSound('play');
  }
}

document.addEventListener('DOMContentLoaded', init);