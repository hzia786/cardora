// js/game-ui.js - Simple local game UI for demo
import { UnoGame } from '../game-engine/game.js';
import { getCardDisplay } from '../game-engine/deck.js';

let game;

function initDemo() {
  game = new UnoGame(1); // solo demo
  const state = game.start();
  render(state);
  document.getElementById('game-status').textContent = 'Game started! Your turn.';
}

function render(state) {
  const hand = game.getPlayerHand(0);
  const handEl = document.getElementById('player-hand');
  handEl.innerHTML = '';
  hand.forEach((card, idx) => {
    const el = document.createElement('div');
    el.className = `card ${card.color || 'black'}`;
    el.textContent = getCardDisplay(card);
    el.onclick = () => play(idx);
    handEl.appendChild(el);
  });
  const top = state.topCard;
  document.getElementById('discard-pile').innerHTML = 
    `<div class="card ${top.color || 'black'}">${getCardDisplay(top)}</div>`;
}

function play(idx) {
  const result = game.playCard(0, idx);
  if (result.error) {
    alert(result.error);
    return;
  }
  if (result.winner !== undefined) {
    alert('You win!');
    return;
  }
  render(result.state);
}

document.getElementById('draw-btn')?.addEventListener('click', () => {
  const result = game.drawCard(0);
  if (result.drawn) render(result.state);
});

document.addEventListener('DOMContentLoaded', initDemo);