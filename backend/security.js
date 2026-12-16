// backend/security.js
import crypto from 'crypto';

export function generateSecureToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function generateRoomCode() {
  // 6-character alphanumeric, uppercase
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

export function validateDisplayName(name) {
  if (!name || typeof name !== 'string') return false;
  const trimmed = name.trim();
  return trimmed.length >= 2 && trimmed.length <= 20 && /^[a-zA-Z0-9 _-]+$/.test(trimmed);
}

export function rateLimitCheck(lastAction, minIntervalMs = 500) {
  return Date.now() - lastAction >= minIntervalMs;
}