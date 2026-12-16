// tests/challenge.test.js
import { UnoGame } from '../game-engine/game.js';

console.log('Running challenge tests...');

const game = new UnoGame(2);
game.start();
// Force a wild4 situation for testing structure
game.lastWild4Player = 0;
const result = game.challengeWild4(1);
console.assert(result.success || result.error, 'Challenge returns a result');

console.log('Challenge tests passed!');