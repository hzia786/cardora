// game-engine/deck.js
export const COLORS = ['red', 'blue', 'green', 'yellow'];
export const NUMBERS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
export const ACTIONS = ['skip', 'reverse', 'draw2'];
export const WILDS = ['wild', 'wild4'];

export function createDeck() {
  const deck = [];
  // Number cards: 0 (1 each), 1-9 (2 each) per color
  for (const color of COLORS) {
    deck.push({ color, value: '0', type: 'number' });
    for (const num of NUMBERS.slice(1)) {
      deck.push({ color, value: num, type: 'number' });
      deck.push({ color, value: num, type: 'number' });
    }
    // Action cards: 2 each per color
    for (const action of ACTIONS) {
      deck.push({ color, value: action, type: 'action' });
      deck.push({ color, value: action, type: 'action' });
    }
  }
  // Wilds: 4 each
  for (let i = 0; i < 4; i++) {
    deck.push({ color: 'black', value: 'wild', type: 'wild' });
    deck.push({ color: 'black', value: 'wild4', type: 'wild' });
  }
  return deck;
}

export function getCardDisplay(card) {
  if (card.type === 'wild') return card.value === 'wild' ? 'Wild' : '+4';
  if (card.type === 'action') {
    const map = { skip: 'Skip', reverse: 'Rev', draw2: '+2' };
    return map[card.value] || card.value;
  }
  return card.value;
}