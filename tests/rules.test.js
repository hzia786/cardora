// tests/rules.test.js
import { isPlayable } from '../game-engine/rules.js';

console.log('Running rules tests...');

const top = { color: 'red', value: '5', type: 'number' };
console.assert(isPlayable({ color: 'red', value: '3', type: 'number' }, top, 'red'), 'Same color playable');
console.assert(isPlayable({ color: 'blue', value: '5', type: 'number' }, top, 'red'), 'Same number playable');
console.assert(!isPlayable({ color: 'blue', value: '3', type: 'number' }, top, 'red'), 'Different color/number not playable');
console.assert(isPlayable({ type: 'wild', value: 'wild' }, top, 'red'), 'Wild always playable');

console.log('Rules tests passed!');