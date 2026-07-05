"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import PartySocket from "partysocket";
import type {
  Card,
  PublicGameState,
  ClientMessage,
  ServerMessage,
  Rank,
} from "@/types/game";

export interface BluffResolveEvent {
  wasBluff: boolean;
  cards: Card[];
  loserId: string;
  loserName: string;
  pileCount: number;
}

export interface PileDiscardEvent {
  count: number;
}

export interface UseGameRoomReturn {
  gameState: PublicGameState | null;
  myHand: Card[];
  myId: string | null;
  lastBluffEvent: BluffResolveEvent | null;
  clearBluffEvent: () => void;
  lastPileDiscardEvent: PileDiscardEvent | null;
  clearPileDiscardEvent: () => void;
  isConnected: boolean;
  error: string | null;
  join: (name: string) => void;
  startGame: (playerCount: number) => void;
  playCards: (cardIds: string[], claimedRank: Rank) => void;
  callBluff: () => void;
  passPlay: () => void;
  restartGame: () => void;
}

export function useGameRoom(
  roomId: string,
  name: string,
  playerCount?: number,
): UseGameRoomReturn {
  const [gameState, setGameState] = useState<PublicGameState | null>(null);
  const [myHand, setMyHand] = useState<Card[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [lastBluffEvent, setLastBluffEvent] =
    useState<BluffResolveEvent | null>(null);
  const [lastPileDiscardEvent, setLastPileDiscardEvent] =
    useState<PileDiscardEvent | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const socketRef = useRef<PartySocket | null>(null);
  // Keep a stable ref to name so the effect doesn't re-run on every keystroke
  const nameRef = useRef(name);
  nameRef.current = name;

  const send = useCallback((msg: ClientMessage) => {
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(msg));
    }
  }, []);

  // Exposed action helpers
  const join = useCallback(
    (playerName: string) => send({ action: "JOIN", name: playerName }),
    [send],
  );

  const startGame = useCallback(
    (playerCount: number) => send({ action: "START_GAME", playerCount }),
    [send],
  );

  const playCards = useCallback(
    (cardIds: string[], claimedRank: Rank) =>
      send({ action: "PLAY_CARDS", cardIds, claimedRank }),
    [send],
  );

  const callBluff = useCallback(() => send({ action: "CALL_BLUFF" }), [send]);

  const passPlay = useCallback(() => send({ action: "PASS" }), [send]);

  const restartGame = useCallback(() => send({ action: "RESTART_GAME" }), [send]);

  const clearBluffEvent = useCallback(() => setLastBluffEvent(null), []);
  const clearPileDiscardEvent = useCallback(() => setLastPileDiscardEvent(null), []);

  useEffect(() => {
    const host = process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? "localhost:1999";

    const socket = new PartySocket({
      host,
      party: "game-room",
      room: roomId,
    });
    socketRef.current = socket;

    // PartySocket generates a stable client-side ID before the WS handshake
    setMyId(socket.id);

    socket.addEventListener("open", () => {
      setIsConnected(true);
      setError(null);
      // Auto-join with the name supplied at mount time
      socket.send(
        JSON.stringify({
          action: "JOIN",
          name: nameRef.current,
          ...(playerCount ? { playerCount } : {}),
        } satisfies ClientMessage),
      );
    });

    socket.addEventListener("message", (evt: MessageEvent<string>) => {
      try {
        const msg = JSON.parse(evt.data) as ServerMessage;

        switch (msg.type) {
          case "GAME_STATE":
            setGameState(msg.state);
            break;

          case "YOUR_HAND": {
            const RANK_VALUES: Record<Rank, number> = {
              "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "10": 10,
              "J": 11, "Q": 12, "K": 13, "A": 14
            };
            const SUIT_VALUES: Record<string, number> = {
              "spades": 4, "hearts": 3, "diamonds": 2, "clubs": 1
            };
            const sortedCards = [...msg.cards].sort((a, b) => {
              const rankDiff = RANK_VALUES[a.rank] - RANK_VALUES[b.rank];
              if (rankDiff !== 0) return rankDiff;
              return SUIT_VALUES[a.suit] - SUIT_VALUES[b.suit];
            });
            setMyHand(sortedCards);
            break;
          }

          case "BLUFF_RESOLVED":
            setLastBluffEvent({
              wasBluff: msg.wasBluff,
              cards: msg.cards,
              loserId: msg.loserId,
              loserName: msg.loserName,
              pileCount: msg.pileCount,
            });
            break;

          case "PILE_DISCARDED":
            setLastPileDiscardEvent({ count: msg.count });
            break;

          case "ERROR":
            setError(msg.message);
            break;
        }
      } catch (e) {
        console.error("[useGameRoom] Failed to parse server message:", e);
      }
    });

    socket.addEventListener("close", () => {
      setIsConnected(false);
    });

    socket.addEventListener("error", () => {
      setError("Connection lost. Please refresh.");
      setIsConnected(false);
    });

    return () => {
      socket.close();
    };
  }, [roomId]); // name intentionally omitted — we use nameRef so re-connecting isn't triggered

  return {
    gameState,
    myHand,
    myId,
    lastBluffEvent,
    clearBluffEvent,
    lastPileDiscardEvent,
    clearPileDiscardEvent,
    isConnected,
    error,
    join,
    startGame,
    playCards,
    callBluff,
    passPlay,
    restartGame,
  };
}
