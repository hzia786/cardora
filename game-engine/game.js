// game-engine/game.js - Core game logic (local + multiplayer)
import { createDeck } from './deck.js';
import { shuffle } from './shuffle.js';
import { isPlayable, getNextPlayer } from './rules.js';

export class UnoGame {
  constructor(playerCount = 2) {
    this.players = Array.from({ length: playerCount }, (_, i) => ({
      id: i,
      hand: [],
      name: `Player ${i + 1}`,
      score: 0
    }));
    this.deck = shuffle(createDeck());
    this.discard = [];
    this.currentPlayer = 0;
    this.direction = 1;
    this.currentColor = null;
    this.drawPending = 0;
    this.started = false;
    this.lastWild4Player = null; // for challenge
  }

  start() {
    for (let i = 0; i < 7; i++) {
      for (const p of this.players) {
        if (this.deck.length === 0) this.reshuffle();
        p.hand.push(this.deck.pop());
      }
    }
    let start = this.deck.pop();
    while (start && start.type === 'wild') {
      this.deck.unshift(start);
      start = this.deck.pop();
    }
    if (start) {
      this.discard.push(start);
      this.currentColor = start.color;
    }
    this.started = true;
    return this.getPublicState();
  }

  playCard(playerIndex, cardIndex, chosenColor = null) {
    if (playerIndex !== this.currentPlayer) return { error: 'Not your turn' };
    const player = this.players[playerIndex];
    const card = player.hand[cardIndex];
    if (!card) return { error: 'Invalid card' };
    const top = this.discard[this.discard.length - 1];
    if (!isPlayable(card, top, this.currentColor)) return { error: 'Cannot play this card' };

    // Handle pending draw
    if (this.drawPending > 0 && card.value !== 'draw2' && card.value !== 'wild4') {
      return { error: 'Must draw pending cards or play stacking card' };
    }

    player.hand.splice(cardIndex, 1);
    this.discard.push(card);

    if (card.type === 'wild') {
      this.currentColor = chosenColor || 'red';
      if (card.value === 'wild4') this.lastWild4Player = playerIndex;
    } else {
      this.currentColor = card.color;
    }

    // Effects
    if (card.value === 'skip') {
      this.currentPlayer = getNextPlayer(this.currentPlayer, this.players, this.direction, true);
    } else if (card.value === 'reverse') {
      this.direction *= -1;
      if (this.players.length === 2) {
        this.currentPlayer = getNextPlayer(this.currentPlayer, this.players, this.direction, true);
      } else {
        this.currentPlayer = getNextPlayer(this.currentPlayer, this.players, this.direction);
      }
    } else if (card.value === 'draw2') {
      this.drawPending = (this.drawPending || 0) + 2;
      this.currentPlayer = getNextPlayer(this.currentPlayer, this.players, this.direction);
    } else if (card.value === 'wild4') {
      this.drawPending = (this.drawPending || 0) + 4;
      this.currentPlayer = getNextPlayer(this.currentPlayer, this.players, this.direction);
    } else {
      this.currentPlayer = getNextPlayer(this.currentPlayer, this.players, this.direction);
    }

    if (player.hand.length === 0) {
      const roundScore = this.calculateRoundScore(playerIndex);
      player.score += roundScore;
      return { winner: playerIndex, roundScore, state: this.getPublicState() };
    }

    return { success: true, state: this.getPublicState() };
  }

  drawCard(playerIndex) {
    if (playerIndex !== this.currentPlayer) return { error: 'Not your turn' };
    let count = Math.max(1, this.drawPending);
    this.drawPending = 0;
    const drawn = [];
    for (let i = 0; i < count; i++) {
      if (this.deck.length === 0) this.reshuffle();
      if (this.deck.length === 0) break;
      const card = this.deck.pop();
      this.players[playerIndex].hand.push(card);
      drawn.push(card);
    }
    // After drawing, turn advances unless it was a forced draw
    if (count === 1) {
      // optional: allow play if playable, but for classic we advance
      this.currentPlayer = getNextPlayer(this.currentPlayer, this.players, this.direction);
    } else {
      this.currentPlayer = getNextPlayer(this.currentPlayer, this.players, this.direction);
    }
    return { drawn, state: this.getPublicState() };
  }

  // Full Wild Draw Four challenge with hand validation
  challengeWild4(challengerIndex) {
    if (this.lastWild4Player === null) return { error: 'Nothing to challenge' };
    const challengedIdx = this.lastWild4Player;
    const challenged = this.players[challengedIdx];
    const topBeforeWild = this.discard[this.discard.length - 2];
    if (!topBeforeWild) return { error: 'Cannot determine previous card' };

    // Check if challenged player had a matching color card (excluding the wild4)
    const hadPlayableColor = challenged.hand.some(c => 
      c.color === topBeforeWild.color && c.type !== 'wild'
    );

    this.lastWild4Player = null;
    this.drawPending = 0;

    if (hadPlayableColor) {
      // Challenge successful: challenged player draws 4
      for (let i = 0; i < 4; i++) {
        if (this.deck.length === 0) this.reshuffle();
        if (this.deck.length) challenged.hand.push(this.deck.pop());
      }
      return { success: true, valid: true, message: 'Challenge successful! Opponent draws 4.' };
    } else {
      // Challenge failed: challenger draws 6 (4 + 2 penalty)
      const challenger = this.players[challengerIndex];
      for (let i = 0; i < 6; i++) {
        if (this.deck.length === 0) this.reshuffle();
        if (this.deck.length) challenger.hand.push(this.deck.pop());
      }
      return { success: true, valid: false, message: 'Challenge failed! You draw 6.' };
    }
  }

  calculateRoundScore(winnerIndex) {
    let total = 0;
    this.players.forEach((p, i) => {
      if (i !== winnerIndex) {
        p.hand.forEach(card => {
          if (card.type === 'number') total += parseInt(card.value, 10) || 0;
          else if (card.type === 'action') total += 20;
          else if (card.type === 'wild') total += 50;
        });
      }
    });
    return total;
  }

  reshuffle() {
    if (this.discard.length <= 1) return;
    const top = this.discard.pop();
    this.deck = shuffle(this.discard);
    this.discard = [top];
  }

  getPublicState() {
    return {
      currentPlayer: this.currentPlayer,
      direction: this.direction,
      currentColor: this.currentColor,
      topCard: this.discard[this.discard.length - 1] || null,
      playerCounts: this.players.map(p => p.hand.length),
      scores: this.players.map(p => p.score),
      drawPending: this.drawPending,
      started: this.started
    };
  }

  getPlayerHand(playerIndex) {
    return this.players[playerIndex]?.hand || [];
  }
}