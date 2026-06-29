"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { RealtimeKitProvider, useRealtimeKitSelector } from "@cloudflare/realtimekit-react";
import { useGameRoom } from "@/hooks/useGameRoom";
import { useRTKRoom } from "@/hooks/useRTKRoom";
import { PlayerHUD } from "@/components/PlayerHUD";
import { PlayerVideoTile } from "@/components/PlayerVideoTile";
import { CenterPile } from "@/components/CenterPile";
import { PlayerHand } from "@/components/PlayerHand";
import { ClaimDialog } from "@/components/ClaimDialog";
import { BluffReveal } from "@/components/BluffReveal";
import type { PublicPlayer, Rank } from "@/types/game";

interface GameClientProps {
  roomId: string;
  initialName: string;
  playerCount: number;
}

// ── Seat distribution ─────────────────────────────────────────────────────────
// Spread opponents around left / top / right of the table.
// "me" is always at the bottom.

interface SeatGroups {
  left: PublicPlayer[];
  top: PublicPlayer[];
  right: PublicPlayer[];
}

function distributeOpponents(opponents: PublicPlayer[]): SeatGroups {
  const n = opponents.length;
  if (n === 0) return { left: [], top: [], right: [] };
  if (n === 1) return { left: [], top: opponents, right: [] };
  if (n === 2) return { left: [opponents[0]], top: [], right: [opponents[1]] };
  if (n === 3)
    return {
      left: [opponents[0]],
      top: [opponents[1]],
      right: [opponents[2]],
    };
  if (n === 4)
    return {
      left: [opponents[0]],
      top: [opponents[1], opponents[2]],
      right: [opponents[3]],
    };
  if (n === 5)
    return {
      left: [opponents[0]],
      top: [opponents[1], opponents[2], opponents[3]],
      right: [opponents[4]],
    };
  // 6+: one each side, rest across the top
  return {
    left: [opponents[0]],
    top: opponents.slice(1, n - 1),
    right: [opponents[n - 1]],
  };
}

// ── Loading screen ────────────────────────────────────────────────────────────

function LoadingScreen({
  roomId,
  error,
}: {
  roomId: string;
  error: string | null;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="glass p-8 text-center max-w-xs w-full">
        <div
          className="text-4xl mb-5 inline-block"
          style={{ animation: "card-float 2s ease-in-out infinite" }}
          aria-hidden="true"
        >
          🃏
        </div>
        <p className="text-white/60 text-sm mb-1">Joining room</p>
        <p className="text-white/90 font-mono font-bold text-lg tracking-widest mb-4">
          {roomId}
        </p>
        {error ? (
          <p role="alert" className="text-rose-400 text-sm">
            {error}
          </p>
        ) : (
          <p className="text-white/25 text-xs">Connecting…</p>
        )}
      </div>
    </div>
  );
}

// ── Waiting / lobby screen ────────────────────────────────────────────────────

function WaitingScreen({
  roomId,
  players,
  myId,
  myIndex,
  playerCount,
  onStart,
}: {
  roomId: string;
  players: { id: string; name: string; isConnected: boolean }[];
  myId: string | null;
  myIndex: number;
  playerCount: number;
  onStart: () => void;
}) {
  const canStart = players.length >= 2;
  const isHost = myIndex === 0;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-14">
      <div className="mb-10 text-center">
        <h1
          className="text-5xl font-black tracking-widest text-white mb-2"
          style={{ textShadow: "0 0 16px rgba(16,185,129,0.65)" }}
        >
          BLUFF
        </h1>
        <p className="text-emerald-400/50 text-xs tracking-[0.3em] uppercase">
          Room&nbsp;
          <span className="font-mono font-bold text-emerald-400/75">
            {roomId}
          </span>
        </p>
      </div>

      <div className="glass p-6 w-full max-w-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white/80 font-semibold text-sm uppercase tracking-wider">
            Players ({players.length}/{playerCount})
          </h2>
          <span className="text-white/30 text-xs">
            {players.length < playerCount
              ? `Waiting for ${playerCount - players.length} more…`
              : "Ready!"}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1 bg-white/10 rounded-full mb-5 overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${(players.length / playerCount) * 100}%` }}
            role="progressbar"
            aria-valuenow={players.length}
            aria-valuemax={playerCount}
          />
        </div>

        <ul className="space-y-2 mb-6" aria-label="Players in lobby">
          {players.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2.5">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  p.isConnected ? "bg-emerald-400" : "bg-white/20"
                }`}
                aria-hidden="true"
              />
              <span className="text-white/80 text-sm flex-1 truncate">
                {p.name}
              </span>
              <div className="flex gap-1">
                {i === 0 && (
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-full font-medium">
                    Host
                  </span>
                )}
                {p.id === myId && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-full font-medium">
                    You
                  </span>
                )}
              </div>
            </li>
          ))}

          {/* Empty seat placeholders */}
          {Array.from({
            length: Math.max(0, playerCount - players.length),
          }).map((_, i) => (
            <li
              key={`empty-${i}`}
              className="flex items-center gap-2.5 opacity-30"
            >
              <span className="w-2 h-2 rounded-full shrink-0 border border-white/30 border-dashed" />
              <span className="text-white/40 text-sm italic">Empty seat</span>
            </li>
          ))}
        </ul>

        {isHost ? (
          <button
            onClick={onStart}
            disabled={!canStart}
            className="
              w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700
              disabled:bg-white/8 disabled:cursor-not-allowed disabled:text-white/30
              text-white font-semibold py-2.5 rounded-xl
              transition
              focus-visible:ring-2 focus-visible:ring-emerald-400
              focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
            "
          >
            {canStart
              ? `Start with ${players.length} player${players.length !== 1 ? "s" : ""}`
              : `Need at least 2 players (${players.length}/2)`}
          </button>
        ) : (
          <p className="text-center text-white/35 text-sm py-1">
            Waiting for host to start…
          </p>
        )}
      </div>

      <p className="mt-6 text-white/25 text-xs text-center">
        Share room code:{" "}
        <span className="font-mono font-bold text-white/45 tracking-widest">
          {roomId}
        </span>
      </p>
    </div>
  );
}

// ── Finished / winner screen ──────────────────────────────────────────────────

function FinishedScreen({
  winner,
  iWon,
}: {
  winner: string | null;
  iWon: boolean;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="glass p-10 text-center max-w-sm w-full">
        <div className="text-6xl mb-5" aria-hidden="true">
          {iWon ? "🏆" : "🎴"}
        </div>
        <h1 className="text-3xl font-black text-white mb-2">
          {iWon ? "You Win!" : `${winner ?? "Someone"} Wins!`}
        </h1>
        <p className="text-white/45 mb-8 text-sm">
          {iWon
            ? "Your poker face is unbeatable."
            : "Better luck next time — maybe bluff harder."}
        </p>
        <a
          href="/"
          className="
            block w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700
            text-white font-semibold py-2.5 rounded-xl transition text-center
            focus-visible:ring-2 focus-visible:ring-emerald-400
            focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
          "
        >
          Play Again
        </a>
      </div>
    </div>
  );
}

// ── Side column of player HUDs (left or right of the table) ──────────────────

function SideColumn({
  players,
  currentTurnId,
  side,
}: {
  players: PublicPlayer[];
  currentTurnId: string | undefined;
  side: "left" | "right";
}) {
  if (players.length === 0) return null;
  return (
    <div
      className={`flex flex-col gap-2 justify-center ${
        side === "left" ? "items-end" : "items-start"
      }`}
    >
      {players.map((p) => (
        <PlayerHUD
          key={p.id}
          player={p}
          isCurrentTurn={currentTurnId === p.id}
          isMe={false}
        />
      ))}
    </div>
  );
}

// ── Main GameClient ───────────────────────────────────────────────────────────

export default function GameClient({
  roomId,
  initialName,
  playerCount,
}: GameClientProps) {
  const { meeting, isReady, error: rtkError } = useRTKRoom(roomId, initialName);

  return (
    <RealtimeKitProvider value={meeting ?? undefined}>
      <GameView
        roomId={roomId}
        initialName={initialName}
        playerCount={playerCount}
        rtkReady={isReady}
        rtkError={rtkError}
      />
    </RealtimeKitProvider>
  );
}

function GameView({
  roomId,
  initialName,
  playerCount,
  rtkReady,
  rtkError,
}: GameClientProps & { rtkReady: boolean; rtkError: string | null }) {
  const {
    gameState,
    myHand,
    myId,
    lastBluffEvent,
    clearBluffEvent,
    isConnected,
    error,
    startGame,
    playCards,
    callBluff,
  } = useGameRoom(roomId, initialName, playerCount);

  // RealtimeKit — video/audio for every player
  // Spread into a new array so React detects reference changes when participants join/leave.
  // (m.participants.joined is mutated in-place by the SDK, same ref = no re-render)
  const participantList = useRealtimeKitSelector((m) =>
    [...m.participants.joined.values()],
  );
  const self = useRealtimeKitSelector((m) => m.self);

  // Match an RTK participant by name to a game player
  const rtkByName = useMemo(() => {
    const map = new Map<string, (typeof participantList)[number]>();
    for (const p of participantList) {
      map.set(p.name, p);
    }
    return map;
  }, [participantList]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  // Toast shown when cards were silently removed to balance the deck
  const [removedToast, setRemovedToast] = useState<number | null>(null);

  // Show the "cards removed" toast once when the game starts
  useEffect(() => {
    if (
      gameState?.status === "playing" &&
      gameState.removedCardCount > 0 &&
      removedToast === null
    ) {
      setRemovedToast(gameState.removedCardCount);
      const t = setTimeout(() => setRemovedToast(null), 6000);
      return () => clearTimeout(t);
    }
  }, [gameState?.status, gameState?.removedCardCount, removedToast]);

  // Derived values
  const myIndex = useMemo(
    () => (gameState ? gameState.players.findIndex((p) => p.id === myId) : -1),
    [gameState, myId],
  );

  const isMyTurn = useMemo(
    () =>
      gameState !== null &&
      myIndex !== -1 &&
      gameState.currentPlayerIndex === myIndex,
    [gameState, myIndex],
  );

  // Any player (except the one who just played) can call bluff at any time
  const canCallBluff = useMemo(
    () =>
      gameState?.status === "playing" &&
      myId !== null &&
      !!gameState?.lastPlay &&
      gameState.lastPlay.playerId !== myId,
    [gameState, myId],
  );

  const currentTurnPlayerId = useMemo(
    () => gameState?.players[gameState.currentPlayerIndex]?.id,
    [gameState],
  );

  // Opponents in seat order, split into zones
  const opponents = useMemo(
    () => gameState?.players.filter((p) => p.id !== myId) ?? [],
    [gameState, myId],
  );

  const { left, top, right } = useMemo(
    () => distributeOpponents(opponents),
    [opponents],
  );

  // Handlers
  const handleToggleCard = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handlePlayCards = useCallback(() => {
    if (selectedIds.size === 0) return;
    setShowClaimDialog(true);
  }, [selectedIds.size]);

  const handleClaimConfirm = useCallback(
    (rank: Rank) => {
      playCards(Array.from(selectedIds), rank);
      setSelectedIds(new Set());
      setShowClaimDialog(false);
    },
    [selectedIds, playCards],
  );

  const handleClaimCancel = useCallback(() => {
    setShowClaimDialog(false);
  }, []);

  // ── Render states ──

  if (!gameState) {
    return <LoadingScreen roomId={roomId} error={error} />;
  }

  if (gameState.status === "waiting") {
    // Use expectedPlayers from server state — this is correct for both
    // the creator (who set it) and joiners (who receive it via broadcast).
    const expectedFromServer = gameState.expectedPlayers ?? playerCount;
    return (
      <WaitingScreen
        roomId={roomId}
        players={gameState.players}
        myId={myId}
        myIndex={myIndex}
        playerCount={expectedFromServer}
        onStart={() => startGame(playerCount)}
      />
    );
  }

  if (gameState.status === "finished") {
    const winnerPlayer = gameState.players.find(
      (p) => p.id === gameState.winner,
    );
    return (
      <FinishedScreen
        winner={winnerPlayer?.name ?? null}
        iWon={gameState.winner === myId}
      />
    );
  }

  // ── Playing state ──
  const currentPlayer = gameState.players[gameState.currentPlayerIndex];

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* ── Header ── */}
      <header className="flex items-center justify-between px-4 py-2.5 border-b border-white/5 shrink-0">
        <span className="text-white/40 text-xs font-mono tracking-widest">
          {roomId}
        </span>
        <span className="text-xs font-medium">
          {isMyTurn ? (
            <span className="text-emerald-400 animate-pulse">Your turn ▶</span>
          ) : (
            <span className="text-white/40">
              {currentPlayer?.name ?? "?"}&apos;s turn
            </span>
          )}
        </span>
        <span className="text-white/30 text-xs">
          {gameState.players.length} players
        </span>
      </header>

      {/* ── Removed-cards toast ── */}
      {removedToast !== null && (
        <div
          role="status"
          aria-live="polite"
          className="absolute top-14 left-1/2 -translate-x-1/2 z-40 glass border-amber-500/30 bg-amber-500/10 px-4 py-2.5 rounded-xl text-amber-300 text-xs shadow-lg max-w-xs w-full text-center"
        >
          🃏 {removedToast} card{removedToast !== 1 ? "s were" : " was"} quietly
          removed to balance the deck between players.
        </div>
      )}

      {/* ── Game error toast ── */}
      {error && (
        <div
          role="alert"
          className="absolute top-14 left-1/2 -translate-x-1/2 z-40 glass bg-rose-500/10 border-rose-500/30 px-4 py-2.5 rounded-xl text-rose-300 text-sm shadow-lg max-w-xs w-full text-center"
        >
          ⚠ {error}
        </div>
      )}

      {/* ── RTK (video/audio) error toast ── */}
      {rtkError && (
        <div
          role="alert"
          className="absolute top-28 left-1/2 -translate-x-1/2 z-40 glass bg-amber-500/10 border-amber-500/30 px-4 py-2.5 rounded-xl text-amber-300 text-xs shadow-lg max-w-xs w-full text-center"
        >
          🎙 Video call unavailable: {rtkError}
        </div>
      )}

      {/* ── Table: three-zone layout ── */}
      <main className="flex-1 flex flex-col min-h-0">
        {/* Top opponents row */}
        {top.length > 0 && (
          <div className="flex justify-center gap-3 px-4 pt-4 pb-2">
            {top.map((p) => {
              const rtkP = rtkByName.get(p.name);
              return rtkP ? (
                <PlayerVideoTile
                  key={p.id}
                  participant={rtkP}
                  isCurrentTurn={currentTurnPlayerId === p.id}
                  cardCount={p.cardCount}
                />
              ) : (
                <PlayerHUD
                  key={p.id}
                  player={p}
                  isCurrentTurn={currentTurnPlayerId === p.id}
                  isMe={false}
                />
              );
            })}
          </div>
        )}

        {/* Middle row: left · center pile · right */}
        <div className="flex-1 flex items-center gap-3 px-3 py-2 min-h-0">
          {/* Left column — show video tiles if RTK is ready, else plain HUDs */}
          <div className="w-28 shrink-0 flex flex-col gap-2 items-end">
            {left.map((p) => {
              const rtkP = rtkByName.get(p.name);
              return rtkP ? (
                <PlayerVideoTile
                  key={p.id}
                  participant={rtkP}
                  isCurrentTurn={currentTurnPlayerId === p.id}
                  cardCount={p.cardCount}
                  size="sm"
                />
              ) : (
                <PlayerHUD
                  key={p.id}
                  player={p}
                  isCurrentTurn={currentTurnPlayerId === p.id}
                  isMe={false}
                />
              );
            })}
          </div>

          {/* Center pile + actions */}
          <div className="flex-1 flex flex-col items-center gap-3">
            <CenterPile
              count={gameState.centerPileCount}
              lastPlay={gameState.lastPlay}
              canCallBluff={canCallBluff}
              onCallBluff={callBluff}
            />

            {isMyTurn && selectedIds.size > 0 && (
              <button
                onClick={handlePlayCards}
                className="
                  bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700
                  text-white font-bold px-8 py-3 rounded-xl
                  shadow-lg shadow-emerald-500/20 transition
                  focus-visible:ring-2 focus-visible:ring-emerald-400
                  focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
                "
              >
                Play {selectedIds.size} card{selectedIds.size !== 1 ? "s" : ""}{" "}
                →
              </button>
            )}

            {isMyTurn && selectedIds.size === 0 && (
              <p className="text-white/30 text-xs text-center">
                {gameState.lastPlay
                  ? "Select cards to play"
                  : "Select cards from your hand to play"}
              </p>
            )}
          </div>

          {/* Right column */}
          <div className="w-28 shrink-0 flex flex-col gap-2 items-start">
            {right.map((p) => {
              const rtkP = rtkByName.get(p.name);
              return rtkP ? (
                <PlayerVideoTile
                  key={p.id}
                  participant={rtkP}
                  isCurrentTurn={currentTurnPlayerId === p.id}
                  cardCount={p.cardCount}
                  size="sm"
                />
              ) : (
                <PlayerHUD
                  key={p.id}
                  player={p}
                  isCurrentTurn={currentTurnPlayerId === p.id}
                  isMe={false}
                />
              );
            })}
          </div>
        </div>

        {/* Bottom: my video tile (or HUD fallback) + mic/cam controls + hand */}
        <div className="shrink-0 pb-3 px-2">
          {myIndex !== -1 && gameState.players[myIndex] && (
            <div className="flex items-center justify-center gap-3 mb-2">
              {self ? (
                <PlayerVideoTile
                  participant={self}
                  isCurrentTurn={isMyTurn}
                  isMe
                  cardCount={gameState.players[myIndex].cardCount}
                />
              ) : (
                <PlayerHUD
                  player={gameState.players[myIndex]}
                  isCurrentTurn={isMyTurn}
                  isMe
                />
              )}

              {/* Mic / Camera toggle buttons */}
              {rtkReady && (
                <div className="flex gap-1.5">
                  <button
                    onClick={() => self?.audioEnabled ? self.disableAudio() : self?.enableAudio()}
                    title={self?.audioEnabled ? "Mute" : "Unmute"}
                    aria-label={
                      self?.audioEnabled
                        ? "Mute microphone"
                        : "Unmute microphone"
                    }
                    className="
                      w-9 h-9 rounded-full glass flex items-center justify-center
                      text-sm transition hover:bg-white/10
                      focus-visible:ring-2 focus-visible:ring-emerald-400
                      focus-visible:ring-offset-1 focus-visible:ring-offset-transparent
                    "
                  >
                    {self?.audioEnabled ? "🎙" : "🔇"}
                  </button>
                  <button
                    onClick={() => self?.videoEnabled ? self.disableVideo() : self?.enableVideo()}
                    title={
                      self?.videoEnabled
                        ? "Turn off camera"
                        : "Turn on camera"
                    }
                    aria-label={
                      self?.videoEnabled
                        ? "Turn off camera"
                        : "Turn on camera"
                    }
                    className="
                      w-9 h-9 rounded-full glass flex items-center justify-center
                      text-sm transition hover:bg-white/10
                      focus-visible:ring-2 focus-visible:ring-emerald-400
                      focus-visible:ring-offset-1 focus-visible:ring-offset-transparent
                    "
                  >
                    {self?.videoEnabled ? "📹" : "📷"}
                  </button>
                </div>
              )}
            </div>
          )}
          <PlayerHand
            cards={myHand}
            selectedIds={selectedIds}
            onToggle={handleToggleCard}
            disabled={!isMyTurn}
          />
        </div>
      </main>

      {/* ── Connection indicator ── */}
      {!isConnected && (
        <div className="fixed bottom-4 left-4 flex items-center gap-2 glass px-3 py-1.5 text-xs text-rose-300 z-30">
          <span
            className="w-1.5 h-1.5 rounded-full bg-rose-400"
            aria-hidden="true"
          />
          Reconnecting…
        </div>
      )}

      {/* ── Modals ── */}
      {showClaimDialog && (
        <ClaimDialog
          selectedCount={selectedIds.size}
          onConfirm={handleClaimConfirm}
          onCancel={handleClaimCancel}
        />
      )}

      {lastBluffEvent && (
        <BluffReveal event={lastBluffEvent} onDone={clearBluffEvent} />
      )}
    </div>
  );
}
