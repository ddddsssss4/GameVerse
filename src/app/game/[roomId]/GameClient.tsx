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
import { useAudio } from "@/components/AudioProvider";
import type { PublicPlayer, Rank } from "@/types/game";

interface GameClientProps {
  roomId: string;
  initialName: string;
  playerCount: number;
}

// ── Seat distribution ─────────────────────────────────────────────────────────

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
    <div className="min-h-screen flex items-center justify-center px-4 animate-fade-in">
      <div className="flex flex-col items-center justify-center gap-8 text-center max-w-xs w-full">
        {/* Rotating card */}
        <div
          style={{
            width: "80px",
            height: "112px",
            background: "#0f0f0f",
            border: "1px solid rgba(255,255,255,0.18)",
            borderRadius: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "36px",
            color: "rgba(255,255,255,0.7)",
            animation: "card-spin 1.1s cubic-bezier(.45,.05,.55,.95) infinite",
            boxShadow:
              "0 0 40px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.08)",
          }}
          aria-hidden="true"
        >
          ♠
        </div>

        <div>
          <p className="text-[#6f6f6f] text-[11px] uppercase tracking-[0.2em] mb-1">
            Joining room
          </p>
          <p className="text-white font-mono font-bold text-lg tracking-widest mb-4">
            {roomId}
          </p>
          {error ? (
            <p role="alert" className="text-[#f87171] text-sm">
              {error}
            </p>
          ) : (
            <p className="text-[#454545] text-xs">Connecting…</p>
          )}
        </div>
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
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-14 animate-fade-in">
      <div className="mb-10 text-center">
        <h1
          className="text-5xl font-bold text-white mb-2"
          style={{ fontFamily: "var(--font-playfair, serif)", letterSpacing: "0.08em" }}
        >
          BLUFF
        </h1>
        <p className="text-[#6f6f6f] text-[11px] tracking-[0.3em] uppercase">
          Room&nbsp;
          <span className="font-mono font-bold text-[#bebebe]">
            {roomId}
          </span>
        </p>
      </div>

      <div className="panel p-8 w-full max-w-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[#bebebe] font-semibold text-[11px] uppercase tracking-widest">
            Players ({players.length}/{playerCount})
          </h2>
          <span className="text-[#6f6f6f] text-[11px] uppercase tracking-wider">
            {players.length < playerCount
              ? `Waiting for ${playerCount - players.length} more…`
              : "Ready!"}
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1 bg-white/10 rounded-full mb-6 overflow-hidden">
          <div
            className="h-full bg-white rounded-full transition-all duration-500"
            style={{ width: `${(players.length / playerCount) * 100}%` }}
            role="progressbar"
            aria-valuenow={players.length}
            aria-valuemax={playerCount}
          />
        </div>

        <ul className="space-y-3 mb-8" aria-label="Players in lobby">
          {players.map((p, i) => (
            <li key={p.id} className="flex items-center gap-3">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  p.isConnected ? "bg-white" : "bg-white/20"
                }`}
                aria-hidden="true"
              />
              <span className="text-white text-[13px] flex-1 truncate">
                {p.name}
              </span>
              <div className="flex gap-2">
                {i === 0 && (
                  <span className="text-[10px] uppercase tracking-wider bg-white/10 text-white px-2 py-1 rounded-sm font-medium">
                    Host
                  </span>
                )}
                {p.id === myId && (
                  <span className="text-[10px] uppercase tracking-wider bg-white text-black px-2 py-1 rounded-sm font-bold">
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
              className="flex items-center gap-3 opacity-40"
            >
              <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-[#2b2b2b]" />
              <span className="text-[#6f6f6f] text-[13px] italic">Empty seat</span>
            </li>
          ))}
        </ul>

        {isHost ? (
          <button
            onClick={onStart}
            disabled={!canStart}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {canStart
              ? `Start with ${players.length} player${players.length !== 1 ? "s" : ""}`
              : `Need at least 2 players (${players.length}/2)`}
          </button>
        ) : (
          <p className="text-center text-[#6f6f6f] text-[11px] uppercase tracking-widest py-1">
            Waiting for host to start…
          </p>
        )}
      </div>

      <p className="mt-8 text-[#6f6f6f] text-[11px] uppercase tracking-widest text-center">
        Share room code:{" "}
        <span className="font-mono font-bold text-[#bebebe] ml-2">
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
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 animate-fade-in">
      <div className="panel p-10 text-center max-w-sm w-full">
        <div className="text-6xl mb-6" aria-hidden="true">
          {iWon ? "♠" : "♦"}
        </div>
        <h1 
          className="text-3xl text-white mb-3"
          style={{ fontFamily: "var(--font-playfair, serif)" }}
        >
          {iWon ? "You Win." : `${winner ?? "Someone"} Wins.`}
        </h1>
        <p className="text-[#6f6f6f] mb-8 text-[13px]">
          {iWon
            ? "Your poker face is unbeatable."
            : "Better luck next time. Trust no one."}
        </p>
        <a href="/" className="btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
          Play Again
        </a>
      </div>
    </div>
  );
}

// ── Main GameClient ───────────────────────────────────────────────────────────

export default function GameClient({
  roomId,
  initialName,
  playerCount,
}: GameClientProps) {
  const gameRoomState = useGameRoom(roomId, initialName, playerCount);
  const { gameState, myId, error } = gameRoomState;

  const myIndex = useMemo(
    () => (gameState ? gameState.players.findIndex((p) => p.id === myId) : -1),
    [gameState, myId],
  );

  // If there's an error and we aren't a valid player, show a full-screen rejection
  // and do NOT connect to the video service.
  if (error && myIndex === -1) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 animate-fade-in text-center">
        <div className="panel max-w-sm w-full p-10 flex flex-col items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 mb-2">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          </div>
          <h1 className="text-2xl text-white font-bold" style={{ fontFamily: "var(--font-playfair, serif)" }}>Access Denied</h1>
          <p className="text-[#bebebe] text-[13px]">{error}</p>
          <a href="/" className="btn-primary mt-4 w-full" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
            Back to Home
          </a>
        </div>
      </div>
    );
  }

  // Still wait for game state to determine if we should proceed
  if (!gameState) {
    return <LoadingScreen roomId={roomId} error={error} />;
  }

  return (
    <GameClientWithRTK
      roomId={roomId}
      initialName={initialName}
      playerCount={playerCount}
      gameRoomState={gameRoomState}
      myIndex={myIndex}
    />
  );
}

function GameClientWithRTK({
  roomId,
  initialName,
  playerCount,
  gameRoomState,
  myIndex,
}: GameClientProps & {
  gameRoomState: ReturnType<typeof useGameRoom>;
  myIndex: number;
}) {
  const { meeting, isReady, error: rtkError } = useRTKRoom(roomId, initialName);

  return (
    <RealtimeKitProvider value={meeting ?? undefined}>
      <GameView
        roomId={roomId}
        initialName={initialName}
        playerCount={playerCount}
        gameRoomState={gameRoomState}
        myIndex={myIndex}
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
  gameRoomState,
  myIndex,
  rtkReady,
  rtkError,
}: GameClientProps & {
  gameRoomState: ReturnType<typeof useGameRoom>;
  myIndex: number;
  rtkReady: boolean;
  rtkError: string | null;
}) {
  const {
    gameState,
    myHand,
    myId,
    lastBluffEvent,
    clearBluffEvent,
    lastPileDiscardEvent,
    clearPileDiscardEvent,
    isConnected,
    error,
    startGame,
    playCards,
    callBluff,
    passPlay,
  } = gameRoomState;

  const { setInPlayground, playSelectCard, playPlayCard, isMuted, toggleMute } = useAudio();

  const participantList = useRealtimeKitSelector((m) =>
    [...m.participants.joined.values()],
  );
  const self = useRealtimeKitSelector((m) => m.self);

  const rtkByName = useMemo(() => {
    const map = new Map<string, (typeof participantList)[number]>();
    for (const p of participantList) {
      map.set(p.name, p);
    }
    return map;
  }, [participantList]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [removedToast, setRemovedToast] = useState<number | null>(null);
  const [pileDiscardToast, setPileDiscardToast] = useState<number | null>(null);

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

  useEffect(() => {
    setInPlayground(gameState?.status === "playing" || gameState?.status === "finished");
  }, [gameState?.status, setInPlayground]);

  useEffect(() => {
    if (lastPileDiscardEvent) {
      setPileDiscardToast(lastPileDiscardEvent.count);
      const t = setTimeout(() => {
        setPileDiscardToast(null);
        clearPileDiscardEvent();
      }, 4000);
      return () => clearTimeout(t);
    }
  }, [lastPileDiscardEvent, clearPileDiscardEvent]);


  const isMyTurn = useMemo(
    () =>
      gameState !== null &&
      myIndex !== -1 &&
      gameState.currentPlayerIndex === myIndex,
    [gameState, myIndex],
  );

  const canCallBluff = useMemo(
    () =>
      gameState?.status === "playing" &&
      myId !== null &&
      !!gameState?.lastPlay &&
      gameState.lastPlay.playerId !== myId,
    [gameState, myId],
  );

  // Can pass: it's my turn, there's a lastPlay, and I'm not the one who played
  const canPass = useMemo(
    () =>
      isMyTurn &&
      gameState?.status === "playing" &&
      myId !== null &&
      !!gameState?.lastPlay &&
      gameState.lastPlay.playerId !== myId,
    [gameState, myId, isMyTurn],
  );

  const currentTurnPlayerId = useMemo(
    () => gameState?.players[gameState.currentPlayerIndex]?.id,
    [gameState],
  );

  const opponents = useMemo(
    () => gameState?.players.filter((p) => p.id !== myId) ?? [],
    [gameState, myId],
  );

  const { left, top, right } = useMemo(
    () => distributeOpponents(opponents),
    [opponents],
  );

  const handleToggleCard = useCallback((id: string) => {
    playSelectCard();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handlePlayCards = useCallback(() => {
    if (selectedIds.size === 0) return;
    
    if (gameState?.lastPlay) {
      // Pile is not empty, rank is already established. Auto-claim.
      playPlayCard();
      playCards(Array.from(selectedIds), gameState.lastPlay.claimedRank);
      setSelectedIds(new Set());
    } else {
      // Pile is empty, player can choose rank.
      setShowClaimDialog(true);
    }
  }, [selectedIds, gameState?.lastPlay, playCards, playPlayCard]);

  const handleClaimConfirm = useCallback(
    (rank: Rank) => {
      playPlayCard();
      playCards(Array.from(selectedIds), rank);
      setSelectedIds(new Set());
      setShowClaimDialog(false);
    },
    [selectedIds, playCards, playPlayCard],
  );

  const handleClaimCancel = useCallback(() => {
    setShowClaimDialog(false);
  }, []);


  if (gameState.status === "waiting") {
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

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden animate-fade-in">
      {/* ── Header ── */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/5 shrink-0">
        <span className="text-[#6f6f6f] text-[11px] font-mono tracking-widest uppercase">
          {roomId}
        </span>
        <span className="text-[11px] font-medium tracking-widest uppercase">
          {isMyTurn ? (
            <span className="text-white animate-pulse">Your Turn</span>
          ) : (
            <span className="text-[#6f6f6f]">
              {currentPlayer?.name ?? "?"}&apos;s Turn
            </span>
          )}
        </span>
        <div className="flex items-center gap-4">
          <span className="text-[#454545] text-[11px] tracking-widest uppercase">
            {gameState.players.length} players
          </span>
          <button
            onClick={toggleMute}
            style={{
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "#fff",
              borderRadius: "50%",
              width: "28px",
              height: "28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
            aria-label={isMuted ? "Unmute Music" : "Mute Music"}
            title={isMuted ? "Unmute Music" : "Mute Music"}
          >
            {isMuted ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
            )}
          </button>
        </div>
      </header>

      {/* ── Removed-cards toast ── */}
      {removedToast !== null && (
        <div
          role="status"
          aria-live="polite"
          className="absolute top-16 left-1/2 -translate-x-1/2 z-40 panel px-6 py-3 rounded-xl text-white text-[13px] max-w-xs w-full text-center"
        >
          ♠ {removedToast} card{removedToast !== 1 ? "s were" : " was"} quietly
          removed to balance the deck.
        </div>
      )}

      {/* ── Pile discarded toast ── */}
      {pileDiscardToast !== null && (
        <div
          role="status"
          aria-live="polite"
          className="absolute top-16 left-1/2 -translate-x-1/2 z-40 panel px-6 py-3 rounded-xl text-white text-[13px] max-w-xs w-full text-center"
        >
          ✦ {pileDiscardToast} card{pileDiscardToast !== 1 ? "s" : ""} discarded — everyone passed.
        </div>
      )}

      {/* ── Game error toast ── */}
      {error && (
        <div
          role="alert"
          className="absolute top-16 left-1/2 -translate-x-1/2 z-40 panel border-[#f87171] px-6 py-3 rounded-xl text-[#f87171] text-[13px] max-w-xs w-full text-center"
        >
          ⚠ {error}
        </div>
      )}

      {/* ── RTK error toast ── */}
      {rtkError && (
        <div
          role="alert"
          className="absolute top-32 left-1/2 -translate-x-1/2 z-40 panel px-6 py-3 rounded-xl text-[#bebebe] text-[13px] max-w-xs w-full text-center"
        >
          Mic/Cam unavailable: {rtkError}
        </div>
      )}

      {/* ── Table: three-zone layout ── */}
      <main className="flex-1 flex flex-col min-h-0">
        {/* Top opponents row */}
        {top.length > 0 && (
          <div className="flex justify-center gap-4 px-6 pt-6 pb-2">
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
        <div className="flex-1 flex items-center justify-between px-6 py-4 min-h-0">
          {/* Left column */}
          <div className="w-32 shrink-0 flex flex-col gap-4 items-end">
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
          <div className="flex-1 flex flex-col items-center justify-center gap-4">
            <CenterPile
              count={gameState.centerPileCount}
              lastPlay={gameState.lastPlay}
              canCallBluff={canCallBluff}
              onCallBluff={callBluff}
              canPass={canPass}
              onPass={passPlay}
            />

            {/* Always show the standard play actions area for the current player */}
            <div className="h-16 flex items-center justify-center">
              {isMyTurn && selectedIds.size > 0 && (
                <button
                  onClick={handlePlayCards}
                  className="btn-primary"
                  style={{ width: 'auto', padding: '0 32px' }}
                >
                  {gameState.lastPlay
                    ? `Play as ${gameState.lastPlay.claimedRank}${selectedIds.size !== 1 ? "s" : ""}`
                    : `Play ${selectedIds.size} Card${selectedIds.size !== 1 ? "s" : ""}`}
                </button>
              )}

              {isMyTurn && selectedIds.size === 0 && (
                <p className="text-[#6f6f6f] text-[11px] uppercase tracking-widest text-center">
                  {gameState.lastPlay
                    ? "Select cards to play on top"
                    : "Select cards from hand"}
                </p>
              )}
            </div>
          </div>

          {/* Right column */}
          <div className="w-32 shrink-0 flex flex-col gap-4 items-start">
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

        {/* Bottom: my video tile (or HUD fallback) + controls + hand */}
        <div className="shrink-0 pb-6 px-4">
          {myIndex !== -1 && gameState.players[myIndex] && (
            <div className="grid grid-cols-3 items-center mb-6">
              <div /> {/* Empty left column for balance */}
              
              <div className="flex justify-center">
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
              </div>

              <div className="flex justify-start pl-6">
                {rtkReady && (
                  <div className="flex gap-2">
                  <button
                    onClick={() => self?.audioEnabled ? self.disableAudio() : self?.enableAudio()}
                    title={self?.audioEnabled ? "Mute" : "Unmute"}
                    className="w-10 h-10 rounded-full panel flex items-center justify-center transition hover:bg-white/10"
                  >
                    {self?.audioEnabled ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
                    )}
                  </button>
                  <button
                    onClick={() => self?.videoEnabled ? self.disableVideo() : self?.enableVideo()}
                    title={self?.videoEnabled ? "Turn off camera" : "Turn on camera"}
                    className="w-10 h-10 rounded-full panel flex items-center justify-center transition hover:bg-white/10"
                  >
                    {self?.videoEnabled ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16"/><path d="M9.5 4h5L17 7h3a2 2 0 0 1 2 2v7.5"/></svg>
                    )}
                  </button>
                </div>
              )}
              </div>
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

      {!isConnected && (
        <div className="fixed bottom-6 left-6 flex items-center gap-3 panel px-4 py-2 text-[11px] uppercase tracking-widest text-[#f87171] z-30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#f87171] animate-pulse" />
          Reconnecting
        </div>
      )}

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
