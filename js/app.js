// app.js - Main app logic
document.addEventListener('DOMContentLoaded', () => {
  // Sound toggle
  const soundBtn = document.getElementById('sound-toggle');
  if (soundBtn) {
    const prefs = window.CardoraStorage?.getPrefs?.() || { soundEnabled: true };
    soundBtn.textContent = prefs.soundEnabled ? '🔊' : '🔇';
    soundBtn.addEventListener('click', () => {
      const prefs = window.CardoraStorage.getPrefs();
      prefs.soundEnabled = !prefs.soundEnabled;
      window.CardoraStorage.savePrefs(prefs);
      soundBtn.textContent = prefs.soundEnabled ? '🔊' : '🔇';
    });
  }

  // Create / Join room buttons
  document.getElementById('create-room-btn')?.addEventListener('click', () => {
    window.location.href = 'lobby.html?create=1';
  });

  document.getElementById('join-room-btn')?.addEventListener('click', () => {
    const code = prompt('Enter room code:');
    if (code) {
      window.location.href = `lobby.html?room=${code.toUpperCase()}`;
    }
  });

  // Simulate online stats (will be real via socket later)
  const online = document.getElementById('online-count');
  if (online) online.textContent = Math.floor(Math.random() * 50) + 10;
  const rooms = document.getElementById('public-rooms');
  if (rooms) rooms.textContent = Math.floor(Math.random() * 20);
  const games = document.getElementById('active-games');
  if (games) games.textContent = Math.floor(Math.random() * 15);
});