// tests/rooms.test.js - Basic room logic unit tests (can be expanded)
import { RoomManager } from '../backend/room-manager.js';

console.log('Running room tests...');

const rm = new RoomManager();
const fakeGuest = { id: 'g1', token: 't1', displayName: 'Test', socketId: 's1' };
const room = rm.createRoom(fakeGuest, { name: 'Test Room', isPublic: true });

console.assert(room.code.length === 6, 'Room code length');
console.assert(room.players.size === 1, 'Host added');
console.assert(rm.getPublicRooms().length === 1, 'Public rooms listed');

const fake2 = { id: 'g2', token: 't2', displayName: 'P2' };
console.assert(rm.addPlayer(room, fake2), 'Second player joins');
console.assert(room.players.size === 2, 'Two players');

console.log('Room tests passed!');