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
        panel p-4 text-center w-full h-full flex flex-col justify-center items-center
        transition-all duration-300 rounded-xl
        ${isCurrentTurn ? "ring-2 ring-inset ring-white/70 z-10" : "border-[rgba(255,255,255,0.08)]"}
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
      <div className="flex items-center justify-center gap-2 mb-2">
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            player.isConnected ? "bg-white" : "bg-[#454545]"
          }`}
          aria-hidden="true"
        />
        <span className="text-[#bebebe] text-[13px] font-medium truncate max-w-24">
          {player.name}
        </span>
      </div>

      {/* Badges */}
      {(isMe || isCurrentTurn) && (
        <div className="flex items-center justify-center flex-wrap gap-2 mb-2">
          {isMe && (
            <span className="text-[10px] uppercase tracking-wider bg-white text-black px-1.5 py-0.5 rounded-sm font-bold leading-none">
              You
            </span>
          )}
          {isCurrentTurn && (
            <span className="text-[10px] uppercase tracking-wider bg-[#1a1a1a] border border-[rgba(255,255,255,0.15)] text-white px-1.5 py-0.5 rounded-sm font-medium leading-none">
              Turn
            </span>
          )}
        </div>
      )}

      {/* Card count */}
      <div className="flex items-center justify-center gap-1 text-[#6f6f6f] text-[11px] uppercase tracking-widest mt-1">
        <span aria-hidden="true">Cards</span>
        <span className="font-mono font-bold text-white ml-1">
          {player.cardCount}
        </span>
      </div>
    </div>
  );
}
