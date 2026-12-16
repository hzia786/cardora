// js/config.js
// Configurable backend URL
// Priority: window.CARDORA_BACKEND_URL > localStorage override > default

const DEFAULT_BACKEND = 'http://localhost:3000';

export const BACKEND_URL =
  (typeof window !== 'undefined' && window.CARDORA_BACKEND_URL) ||
  (typeof localStorage !== 'undefined' && localStorage.getItem('cardora_backend_url')) ||
  DEFAULT_BACKEND;

export const SOCKET_URL = BACKEND_URL;

// Helper to set backend URL at runtime (useful for demos)
export function setBackendUrl(url) {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('cardora_backend_url', url);
  }
  if (typeof window !== 'undefined') {
    window.CARDORA_BACKEND_URL = url;
  }
}