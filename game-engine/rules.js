// game-engine/rules.js
export function isPlayable(card, topCard, currentColor) {
  if (card.type === 'wild') return true;
  if (card.color === currentColor || card.color === topCard.color) return true;
  if (card.value === topCard.value && card.type !== 'wild') return true;
  return false;
}

export function getNextPlayer(current, players, direction, skipped = false) {
  const len = players.length;
  let next = (current + direction + len) % len;
  if (skipped) next = (next + direction + len) % len;
  return next;
}