// tests/game-engine.test.js
import { createDeck } from '../game-engine/deck.js';
import { UnoGame } from '../game-engine/game.js';

console.log('Running game engine tests...');

const deck = createDeck();
console.assert(deck.length === 108, `Deck should have 108 cards, got ${deck.length}`);

const game = new UnoGame(2);
const state = game.start();
console.assert(state.started, 'Game should start');
console.assert(game.getPlayerHand(0).length === 7, 'Should deal 7 cards');

console.log('All basic tests passed!');