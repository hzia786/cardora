// guest.js - Guest identity management
const ADJECTIVES = ['Red', 'Blue', 'Green', 'Yellow', 'Happy', 'Pixel', 'Swift', 'Bold', 'Lucky', 'Wild'];
const ANIMALS = ['Tiger', 'Falcon', 'Dragon', 'Wolf', 'Fox', 'Bear', 'Eagle', 'Shark', 'Panda', 'Lion'];

function generateGuestName() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  const num = Math.floor(Math.random() * 90) + 10;
  return `${adj}${animal}${num}`;
}

function generateGuestId() {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

function initGuest() {
  let guest = getGuestFromStorage();
  if (!guest) {
    guest = {
      id: generateGuestId(),
      displayName: generateGuestName(),
      avatarColor: getRandomColor(),
      avatarIcon: '🃏',
      createdAt: Date.now()
    };
    saveGuestToStorage(guest);
  }
  updateGuestUI(guest);
  return guest;
}

function getRandomColor() {
  const colors = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00'];
  return colors[Math.floor(Math.random() * colors.length)];
}

function updateGuestUI(guest) {
  const nameEl = document.getElementById('display-name');
  const avatarEl = document.getElementById('guest-avatar');
  if (nameEl) nameEl.textContent = guest.displayName;
  if (avatarEl) {
    avatarEl.style.background = guest.avatarColor;
    avatarEl.textContent = guest.displayName.charAt(0);
  }
}

function changeDisplayName(newName) {
  if (!newName || newName.length < 2 || newName.length > 20) return false;
  const guest = getGuestFromStorage();
  if (guest) {
    guest.displayName = newName.trim();
    saveGuestToStorage(guest);
    updateGuestUI(guest);
    return true;
  }
  return false;
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  initGuest();
});

window.CardoraGuest = { initGuest, changeDisplayName, generateGuestName };