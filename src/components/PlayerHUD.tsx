"use client";

import type { PublicPlayer } from "@/types/game";

export interface PlayerHUDProps {
  player: PublicPlayer;
  isCurrentTurn: boolean;
  isMe: boolean;
}

export function PlayerHUD({ player, isCurrentTurn, isMe }: PlayerHUDProps) {
  return (
    <div
      className={`
        glass px-3 py-2.5 min-w-27.5 text-center
        transition-all duration-300
        ${isCurrentTurn ? "animate-glow-pulse border-emerald-500/55!" : ""}
        ${!player.isConnected ? "opacity-40" : ""}
      `}
      aria-label={[
        player.name,
        `${player.cardCount} cards`,
        isCurrentTurn ? "current turn" : null,
        isMe ? "you" : null,
        !player.isConnected ? "disconnected" : null,
      ]
        .filter(Boolean)
        .join(", ")}
    >
      {/* Name row */}
      <div className="flex items-center justify-center gap-1.5 mb-1">
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            player.isConnected ? "bg-emerald-400" : "bg-white/20"
          }`}
          aria-hidden="true"
        />
        <span className="text-white/80 text-sm font-medium truncate max-w-21">
          {player.name}
        </span>
      </div>

      {/* Badges */}
      {(isMe || isCurrentTurn) && (
        <div className="flex items-center justify-center flex-wrap gap-1 mb-1.5">
          {isMe && (
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-full font-medium leading-none">
              You
            </span>
          )}
          {isCurrentTurn && (
            <span className="text-[10px] bg-emerald-500/25 text-emerald-200 px-1.5 py-0.5 rounded-full font-medium leading-none">
              ▶ Turn
            </span>
          )}
        </div>
      )}

      {/* Card count */}
      <div className="flex items-center justify-center gap-1 text-white/45 text-xs">
        <span aria-hidden="true">🎴</span>
        <span aria-hidden="true">×</span>
        <span className="font-mono font-semibold text-white/65">
          {player.cardCount}
        </span>
      </div>
    </div>
  );
}
