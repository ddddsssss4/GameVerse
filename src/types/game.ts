// ─── Primitives ───────────────────────────────────────────────────────────────

export type Suit = "hearts" | "diamonds" | "clubs" | "spades";

export type Rank =
  "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K" | "A";

export interface Card {
  /** Unique ID, e.g. "A-hearts" */
  id: string;
  suit: Suit;
  rank: Rank;
}

// ─── Public (broadcast to all clients) ────────────────────────────────────────

export interface PublicPlayer {
  id: string;
  name: string;
  cardCount: number;
  isConnected: boolean;
}

/** The last play that is visible to everyone (no actual cards) */
export interface LastPlay {
  playerId: string;
  playerName: string;
  claimedRank: Rank;
  claimedCount: number;
}

export type GameStatus = "waiting" | "playing" | "finished";

export interface PublicGameState {
  status: GameStatus;
  players: PublicPlayer[];
  /** Index into players array whose turn it is */
  currentPlayerIndex: number;
  centerPileCount: number;
  lastPlay: LastPlay | null;
  /** Player ID of the winner (only set when status === "finished") */
  winner: string | null;
  /** How many players the host configured the room for */
  expectedPlayers: number;
  /** Cards silently removed to make the deck divide evenly (0 if none) */
  removedCardCount: number;
}

// ─── Client → Server ──────────────────────────────────────────────────────────

export type ClientMessage =
  | { action: "JOIN"; name: string; playerCount?: number }
  | { action: "START_GAME"; playerCount: number }
  | { action: "RESTART_GAME" }
  | { action: "PLAY_CARDS"; cardIds: string[]; claimedRank: Rank }
  | { action: "CALL_BLUFF" }
  | { action: "PASS" };

// ─── Server → Client ──────────────────────────────────────────────────────────

export type ServerMessage =
  | { type: "GAME_STATE"; state: PublicGameState }
  /** Private – sent only to the player whose hand changed */
  | { type: "YOUR_HAND"; cards: Card[] }
  /** Broadcast when a bluff is challenged */
  | {
      type: "BLUFF_RESOLVED";
      wasBluff: boolean;
      /** The actual cards that were played (now revealed) */
      cards: Card[];
      loserId: string;
      loserName: string;
      /** How many cards moved to the loser's hand */
      pileCount: number;
    }
  | { type: "ERROR"; message: string }
  /** Broadcast when all players pass and the center pile is discarded */
  | { type: "PILE_DISCARDED"; count: number };
