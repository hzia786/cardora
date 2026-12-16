// js/room-manager.js
import { emit, on } from './socket.js';

export function createRoom(options) {
  return new Promise((resolve) => {
    emit('room:create', options, (res) => resolve(res));
  });
}

export function joinRoom(code, password) {
  return new Promise((resolve) => {
    emit('room:join', { code, password }, (res) => resolve(res));
  });
}

export function leaveRoom() {
  emit('room:leave');
}

export function setReady(ready) {
  emit('room:ready', { ready });
}

export function startGame() {
  emit('room:start');
}

export function playCard(cardIndex, chosenColor) {
  return new Promise((resolve) => {
    emit('game:play-card', { cardIndex, chosenColor }, resolve);
  });
}

export function drawCard() {
  return new Promise((resolve) => {
    emit('game:draw-card', {}, resolve);
  });
}

export function challengeWild4() {
  return new Promise((resolve) => {
    emit('game:challenge', {}, resolve);
  });
}

export function kickPlayer(targetId) {
  emit('room:kick', { targetId });
}

export function spectateRoom(code) {
  return new Promise((resolve) => {
    emit('room:spectate', { code }, resolve);
  });
}

export function listPublicRooms() {
  return new Promise((resolve) => {
    emit('rooms:list', resolve);
  });
}

export function onRoomState(handler) {
  on('room:state', handler);
}

export function onGameUpdate(handler) {
  on('game:update', handler);
}

export function onGameStarted(handler) {
  on('game:started', handler);
}

export function onGamePrivate(handler) {
  on('game:private', handler);
}

export function onChat(handler) {
  on('chat:message', handler);
}

export function onRoomsUpdate(handler) {
  on('rooms:update', handler);
}