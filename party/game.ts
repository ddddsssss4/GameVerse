import { Server, routePartykitRequest, type Connection } from "partyserver";
import type {
  Card,
  Rank,
  Suit,
  PublicGameState,
  PublicPlayer,
  ServerMessage,
  ClientMessage,
} from "../src/types/game";

// ─── Server-side only state ────────────────────────────────────────────────────

interface ServerPlayer {
  id: string;
  name: string;
  hand: Card[];
  isConnected: boolean;
}

interface ServerGameState {
  status: "waiting" | "playing" | "finished";
  players: Map<string, ServerPlayer>;
  playerOrder: string[];
  currentPlayerIndex: number;
  centerPile: Card[];
  lastPlay: {
    playerId: string;
    cards: Card[];
    claimedRank: Rank;
    claimedCount: number;
  } | null;
  winner: string | null;
  expectedPlayers: number;
  removedCardCount: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const SUITS: Suit[] = ["hearts", "diamonds", "clubs", "spades"];
const RANKS: Rank[] = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
];

function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}-${suit}`, suit, rank });
    }
  }
  return deck;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── PartyKit Server ──────────────────────────────────────────────────────────

export class GameRoom extends Server {
  private state: ServerGameState;

  constructor(state: DurableObjectState, env: any) {
    super(state, env);
    this.state = {
      status: "waiting",
      players: new Map(),
      playerOrder: [],
      currentPlayerIndex: 0,
      centerPile: [],
      lastPlay: null,
      winner: null,
      expectedPlayers: 6,
      removedCardCount: 0,
    };
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  onConnect(conn: Connection) {
    // Send current public state to the newly connected client only.
    // They'll join formally via the JOIN message.
    this.sendTo(conn, { type: "GAME_STATE", state: this.getPublicState() });
  }

  onClose(conn: Connection) {
    const player = this.state.players.get(conn.id);
    if (player) {
      player.isConnected = false;
      this.broadcastState();
    }
  }

  onMessage(conn: Connection, raw: string) {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw) as ClientMessage;
    } catch {
      this.sendError(conn, "Invalid JSON");
      return;
    }

    switch (msg.action) {
      case "JOIN":
        this.handleJoin(conn, msg.name, msg.playerCount);
        break;
      case "START_GAME":
        this.handleStartGame(conn, msg.playerCount ?? 6);
        break;
      case "RESTART_GAME":
        this.handleRestartGame(conn);
        break;
      case "PLAY_CARDS":
        this.handlePlayCards(conn, msg.cardIds, msg.claimedRank);
        break;
      case "CALL_BLUFF":
        this.handleCallBluff(conn);
        break;
      case "PASS":
        this.handlePass(conn);
        break;
      default:
        this.sendError(conn, "Unknown action");
    }
  }

  // ── Handlers ──────────────────────────────────────────────────────────────

  private handleJoin(
    conn: Connection,
    rawName: string,
    playerCount?: number,
  ) {
    const name = (rawName ?? "").trim().slice(0, 20) || "Anonymous";

    // Re-connecting player: restore their connection flag and state immediately
    const existing = this.state.players.get(conn.id);
    if (existing) {
      existing.name = name;
      existing.isConnected = true;
      this.broadcastState();
      return;
    }

    if (this.state.status !== "waiting") {
      this.sendError(conn, "Game is already in progress");
      return;
    }

    if (this.state.playerOrder.length >= this.state.expectedPlayers) {
      this.sendError(conn, "Room is already filled");
      return;
    }

    const player: ServerPlayer = {
      id: conn.id,
      name,
      hand: [],
      isConnected: true,
    };
    this.state.players.set(conn.id, player);
    this.state.playerOrder.push(conn.id);

    // First player to join is the host — lock in their chosen player count
    // so every joiner immediately sees the correct expected total.
    if (this.state.playerOrder.length === 1 && playerCount) {
      this.state.expectedPlayers = Math.min(8, Math.max(2, playerCount));
    }

    this.broadcastState();
  }

  private handleStartGame(conn: Connection, playerCount: number) {
    if (this.state.status !== "waiting") {
      this.sendError(conn, "Game is already started");
      return;
    }

    const connectedIds = this.state.playerOrder.filter(
      (id) => this.state.players.get(id)?.isConnected,
    );

    if (connectedIds.length < 2) {
      this.sendError(conn, "Need at least 2 players to start");
      return;
    }

    // Only connected players participate in this round
    this.state.playerOrder = connectedIds;
    const n = this.state.playerOrder.length;

    // Trim the deck so it divides evenly among the actual players.
    // Cards are already shuffled, so dropping from the end is random.
    let deck = shuffle(createDeck());
    const remainder = deck.length % n;
    if (remainder !== 0) {
      deck = deck.slice(0, deck.length - remainder);
    }
    this.state.removedCardCount = remainder;

    // Deal round-robin
    deck.forEach((card, i) => {
      const playerId = this.state.playerOrder[i % n];
      this.state.players.get(playerId)!.hand.push(card);
    });

    this.state.status = "playing";
    this.state.expectedPlayers = Math.max(playerCount, n);
    this.state.currentPlayerIndex = 0;
    this.state.centerPile = [];
    this.state.lastPlay = null;
    this.state.winner = null;

    // Broadcast public state first so everyone sees the game has started
    this.broadcastState();

    // Then privately send each player their hand
    for (const playerId of this.state.playerOrder) {
      const player = this.state.players.get(playerId)!;
      const playerConn = this.getConnection(playerId);
      if (playerConn) {
        this.sendHandTo(playerConn, player);
      }
    }
  }

  private handlePlayCards(
    conn: Connection,
    cardIds: string[],
    claimedRank: Rank,
  ) {
    if (this.state.status !== "playing") {
      this.sendError(conn, "Game is not in progress");
      return;
    }

    const currentPlayerId =
      this.state.playerOrder[this.state.currentPlayerIndex];
    if (conn.id !== currentPlayerId) {
      this.sendError(conn, "It's not your turn");
      return;
    }

    const player = this.state.players.get(conn.id);
    if (!player) {
      this.sendError(conn, "Player not found");
      return;
    }

    if (!cardIds || cardIds.length === 0) {
      this.sendError(conn, "Must play at least one card");
      return;
    }

    if (this.state.lastPlay && claimedRank !== this.state.lastPlay.claimedRank) {
      this.sendError(conn, `You must play ${this.state.lastPlay.claimedRank}s`);
      return;
    }

    // Find cards in the player's hand
    const cardIdsSet = new Set(cardIds);
    const playedCards: Card[] = [];
    const remainingHand: Card[] = [];

    for (const card of player.hand) {
      if (cardIdsSet.has(card.id)) {
        playedCards.push(card);
      } else {
        remainingHand.push(card);
      }
    }

    if (playedCards.length !== cardIds.length) {
      this.sendError(conn, "One or more cards not found in your hand");
      return;
    }

    // Move cards to center pile
    player.hand = remainingHand;
    this.state.centerPile.push(...playedCards);

    this.state.lastPlay = {
      playerId: conn.id,
      cards: playedCards,
      claimedRank,
      claimedCount: playedCards.length,
    };

    // Check for win condition before advancing turn
    if (player.hand.length === 0) {
      this.state.status = "finished";
      this.state.winner = conn.id;
      this.broadcastState();
      // Still send updated (empty) hand to the winner
      this.sendHandTo(conn, player);
      return;
    }

    // Advance turn
    this.state.currentPlayerIndex =
      (this.state.currentPlayerIndex + 1) % this.state.playerOrder.length;

    this.broadcastState();
    this.sendHandTo(conn, player);
  }

  private handleRestartGame(conn: Connection) {
    // Only allow restart when the game is finished
    if (this.state.status !== "finished") {
      this.sendError(conn, "Game is not finished yet");
      return;
    }

    // Only allow a current player to trigger the restart
    if (!this.state.players.has(conn.id)) {
      this.sendError(conn, "You are not part of this game");
      return;
    }

    const connectedIds = this.state.playerOrder.filter(
      (id) => this.state.players.get(id)?.isConnected,
    );

    if (connectedIds.length < 2) {
      this.sendError(conn, "Need at least 2 connected players to restart");
      return;
    }

    // Reset each player's hand
    for (const [, player] of this.state.players) {
      player.hand = [];
    }

    // Re-deal fresh deck to connected players only
    this.state.playerOrder = connectedIds;
    const n = connectedIds.length;
    let deck = shuffle(createDeck());
    const remainder = deck.length % n;
    if (remainder !== 0) {
      deck = deck.slice(0, deck.length - remainder);
    }
    this.state.removedCardCount = remainder;

    deck.forEach((card, i) => {
      const playerId = this.state.playerOrder[i % n];
      this.state.players.get(playerId)!.hand.push(card);
    });

    this.state.status = "playing";
    this.state.currentPlayerIndex = 0;
    this.state.centerPile = [];
    this.state.lastPlay = null;
    this.state.winner = null;

    // Broadcast new public state
    this.broadcastState();

    // Send each player their new hand
    for (const playerId of this.state.playerOrder) {
      const player = this.state.players.get(playerId)!;
      const playerConn = this.getConnection(playerId);
      if (playerConn) {
        this.sendHandTo(playerConn, player);
      }
    }
  }

  private handleCallBluff(conn: Connection) {
    if (this.state.status !== "playing") {
      this.sendError(conn, "Game is not in progress");
      return;
    }

    if (!this.state.lastPlay) {
      this.sendError(conn, "No cards have been played yet");
      return;
    }

    if (conn.id === this.state.lastPlay.playerId) {
      this.sendError(conn, "You cannot call bluff on your own play");
      return;
    }

    const { lastPlay, centerPile } = this.state;
    const { playerId: playedById, cards: playedCards, claimedRank } = lastPlay;

    // A bluff means any of the played cards' rank differs from the claimed rank
    const wasBluff = playedCards.some((c) => c.rank !== claimedRank);

    // Loser: if it WAS a bluff, the player who played lied → they lose.
    //        if it was NOT a bluff, the caller was wrong → caller loses.
    const loserId = wasBluff ? playedById : conn.id;
    const loser = this.state.players.get(loserId)!;
    const pileCount = centerPile.length;

    // Broadcast BLUFF_RESOLVED before mutating state so clients get the full picture
    const loserPlayerForName = this.state.players.get(loserId)!;
    const resolvedMsg: ServerMessage = {
      type: "BLUFF_RESOLVED",
      wasBluff,
      cards: [...playedCards],
      loserId,
      loserName: loserPlayerForName.name,
      pileCount,
    };
    this.broadcastMessage(resolvedMsg);

    // Loser picks up the entire center pile
    loser.hand.push(...centerPile);
    this.state.centerPile = [];
    this.state.lastPlay = null;

    // Next turn logic:
    // User requested that the person who successfully calls the bluff gets the turn.
    const nextPlayerId = wasBluff ? conn.id : playedById;
    let nextIndex = this.state.playerOrder.indexOf(nextPlayerId);
    
    // Fallback in case of index issues
    if (nextIndex === -1) {
      nextIndex = (this.state.currentPlayerIndex + 1) % this.state.playerOrder.length;
    }
    
    this.state.currentPlayerIndex = nextIndex;

    this.broadcastState();

    // Send loser their updated hand privately
    const loserConn = this.getConnection(loserId);
    if (loserConn) {
      this.sendHandTo(loserConn, loser);
    }
  }

  private handlePass(conn: Connection) {
    if (this.state.status !== "playing") {
      this.sendError(conn, "Game is not in progress");
      return;
    }

    if (!this.state.lastPlay) {
      this.sendError(conn, "Nothing to pass on — no cards have been played yet");
      return;
    }

    const currentPlayerId =
      this.state.playerOrder[this.state.currentPlayerIndex];
    if (conn.id !== currentPlayerId) {
      this.sendError(conn, "It's not your turn");
      return;
    }

    if (conn.id === this.state.lastPlay.playerId) {
      this.sendError(conn, "You cannot pass on your own play");
      return;
    }

    // Advance to the next player
    const nextIndex =
      (this.state.currentPlayerIndex + 1) % this.state.playerOrder.length;
    this.state.currentPlayerIndex = nextIndex;
    const nextPlayerId = this.state.playerOrder[nextIndex];

    // If the turn has cycled back to the original player, discard the pile
    if (nextPlayerId === this.state.lastPlay.playerId) {
      const discardedCount = this.state.centerPile.length;
      this.state.centerPile = [];
      this.state.removedCardCount += discardedCount;
      this.state.lastPlay = null;

      // Broadcast pile discard event so UI can show a message
      this.broadcastMessage({ type: "PILE_DISCARDED", count: discardedCount });
    }

    this.broadcastState();
  }

  // ── Utility ───────────────────────────────────────────────────────────────

  private getPublicState(): PublicGameState {
    const players: PublicPlayer[] = this.state.playerOrder.map((id) => {
      const p = this.state.players.get(id)!;
      return {
        id: p.id,
        name: p.name,
        cardCount: p.hand.length,
        isConnected: p.isConnected,
      };
    });

    const lastPlay = this.state.lastPlay
      ? {
          playerId: this.state.lastPlay.playerId,
          playerName:
            this.state.players.get(this.state.lastPlay.playerId)?.name ??
            "Unknown",
          claimedRank: this.state.lastPlay.claimedRank,
          claimedCount: this.state.lastPlay.claimedCount,
        }
      : null;

    return {
      status: this.state.status,
      players,
      currentPlayerIndex: this.state.currentPlayerIndex,
      centerPileCount: this.state.centerPile.length,
      lastPlay,
      winner: this.state.winner,
      expectedPlayers: this.state.expectedPlayers,
      removedCardCount: this.state.removedCardCount,
    };
  }

  private broadcastState() {
    this.broadcastMessage({ type: "GAME_STATE", state: this.getPublicState() });
  }

  private sendHandTo(conn: Connection, player: ServerPlayer) {
    this.sendTo(conn, { type: "YOUR_HAND", cards: player.hand });
  }

  private sendTo(conn: Connection, msg: ServerMessage) {
    conn.send(JSON.stringify(msg));
  }

  private broadcastMessage(msg: ServerMessage) {
    super.broadcast(JSON.stringify(msg));
  }

  private sendError(conn: Connection, message: string) {
    this.sendTo(conn, { type: "ERROR", message });
  }
}

export default {
  async fetch(request: Request, env: any): Promise<Response> {
    return (
      (await routePartykitRequest(request, env)) ||
      new Response("Not Found", { status: 404 })
    );
  }
};
// Trigger hot reload
