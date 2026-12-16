// backend/game-manager.js
import { UnoGame } from '../game-engine/game.js';

export class GameManager {
  startGame(room) {
    const playerList = Array.from(room.players.values()).map(p => p.guest);
    if (playerList.length < 2) return { error: 'Need at least 2 players' };

    const game = new UnoGame(playerList.length);
    // Map guest IDs to player indices
    const playerMap = new Map();
    playerList.forEach((g, i) => {
      playerMap.set(g.id, i);
      game.players[i].name = g.displayName;
      game.players[i].guestId = g.id;
    });

    const state = game.start();
    room.game = { instance: game, playerMap };
    room.status = 'playing';
    room.lastActivity = Date.now();

    return { success: true, publicState: this.getPublicState(room) };
  }

  getPublicState(room) {
    if (!room.game) return null;
    const g = room.game.instance;
    return {
      ...g.getPublicState(),
      players: g.players.map((p, i) => ({
        index: i,
        name: p.name,
        guestId: p.guestId,
        cardCount: p.hand.length,
        connected: room.players.get(p.guestId)?.connected ?? false
      })),
      roomCode: room.code
    };
  }

  getPrivateState(room, guestId) {
    if (!room.game) return null;
    const idx = room.game.playerMap.get(guestId);
    if (idx === undefined) return null;
    return {
      hand: room.game.instance.getPlayerHand(idx),
      playerIndex: idx
    };
  }

  playCard(room, guestId, cardIndex, chosenColor) {
    if (!room.game || room.status !== 'playing') return { error: 'No active game' };
    const idx = room.game.playerMap.get(guestId);
    if (idx === undefined) return { error: 'Not in game' };

    const result = room.game.instance.playCard(idx, cardIndex, chosenColor);
    room.lastActivity = Date.now();

    if (result.winner !== undefined) {
      room.status = 'finished';
    }
    return { ...result, publicState: this.getPublicState(room) };
  }

  drawCard(room, guestId) {
    if (!room.game || room.status !== 'playing') return { error: 'No active game' };
    const idx = room.game.playerMap.get(guestId);
    if (idx === undefined) return { error: 'Not in game' };

    const result = room.game.instance.drawCard(idx);
    room.lastActivity = Date.now();
    return { ...result, publicState: this.getPublicState(room) };
  }
}

export const gameManager = new GameManager();