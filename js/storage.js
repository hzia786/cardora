// storage.js - Local storage helpers
const STORAGE_KEY = 'cardora_guest';
const PREFS_KEY = 'cardora_prefs';

function getGuestFromStorage() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

function saveGuestToStorage(guest) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guest));
  } catch (e) {
    console.warn('Failed to save guest', e);
  }
}

function getPrefs() {
  try {
    const data = localStorage.getItem(PREFS_KEY);
    return data ? JSON.parse(data) : { soundEnabled: true, reducedMotion: false };
  } catch {
    return { soundEnabled: true };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (e) {
    console.warn('Failed to save prefs', e);
  }
}

window.CardoraStorage = { getGuestFromStorage, saveGuestToStorage, getPrefs, savePrefs };