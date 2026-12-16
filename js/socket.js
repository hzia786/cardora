// js/socket.js
import { io } from 'https://cdn.socket.io/4.7.2/socket.io.esm.min.js';
import { SOCKET_URL } from './config.js';

let socket = null;
let token = null;

export function getSocket() {
  return socket;
}

export function connectGuest(displayName, existingToken) {
  return new Promise((resolve, reject) => {
    if (socket) socket.disconnect();
    socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
      socket.emit('guest:connect', { token: existingToken || token, displayName });
    });

    socket.on('guest:connected', (data) => {
      token = data.token;
      localStorage.setItem('cardora_token', token);
      resolve(data);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connect error', err);
      reject(err);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });
  });
}

export function getToken() {
  return token || localStorage.getItem('cardora_token');
}

export function on(event, handler) {
  if (socket) socket.on(event, handler);
}

export function emit(event, data, cb) {
  if (socket) socket.emit(event, data, cb);
}

export function disconnect() {
  if (socket) socket.disconnect();
}