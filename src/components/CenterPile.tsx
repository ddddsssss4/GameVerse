"use client";

import type { LastPlay } from "@/types/game";

export interface CenterPileProps {
  count: number;
  lastPlay: LastPlay | null;
  canCallBluff: boolean;
  onCallBluff: () => void;
}

export function CenterPile({
  count,
  lastPlay,
  canCallBluff,
  onCallBluff,
}: CenterPileProps) {
  return (
    <div className="flex flex-col items-center gap-3" aria-label="Center pile">
      {/* Visual card stack */}
      {count === 0 ? (
        <div
          className="w-18 h-25 rounded-xl border-2 border-dashed border-white/15 flex items-center justify-center"
          aria-label="Empty pile"
        >
          <span className="text-white/20 text-[11px] text-center leading-tight px-1">
            No
            <br />
            cards
          </span>
        </div>
      ) : (
        <div
          className="relative w-18 h-25"
          aria-label={`${count} cards in the pile`}
        >
          {/* Bottom layer */}
          <div
            className="absolute inset-0 card-back rounded-xl"
            style={{ transform: "rotate(-4deg) translate(-5px, -3px)" }}
            aria-hidden="true"
          />
          {/* Middle layer */}
          <div
            className="absolute inset-0 card-back rounded-xl"
            style={{ transform: "rotate(2.5deg) translate(3px, -2px)" }}
            aria-hidden="true"
          />
          {/* Top layer */}
          <div
            className="absolute inset-0 card-back rounded-xl"
            style={{ transform: "rotate(-1deg)" }}
            aria-hidden="true"
          />
          {/* Count badge */}
          <div
            className="absolute -top-2.5 -right-2.5 bg-emerald-500 text-white text-[11px] font-bold min-w-5.5 h-5.5 px-1 rounded-full flex items-center justify-center shadow-lg z-10"
            aria-hidden="true"
          >
            {count > 99 ? "99+" : count}
          </div>
        </div>
      )}

      {/* Last play description */}
      {lastPlay ? (
        <div className="text-center max-w-50">
          <p className="text-white/60 text-sm leading-snug">
            <span className="text-white/85 font-semibold">
              {lastPlay.playerName}
            </span>
            {" played "}
            <span className="text-emerald-300 font-bold">
              {lastPlay.claimedCount}&nbsp;{lastPlay.claimedRank}
              {lastPlay.claimedCount !== 1 ? "s" : ""}
            </span>
          </p>
        </div>
      ) : (
        <p className="text-white/25 text-xs italic">No plays yet</p>
      )}

      {/* Call Bluff button */}
      {canCallBluff && (
        <button
          onClick={onCallBluff}
          className="
            px-5 py-2.5 rounded-xl font-bold text-white text-sm
            bg-rose-500/15 border border-rose-500/45
            hover:bg-rose-500/28 hover:border-rose-400/70
            active:bg-rose-500/40
            animate-bluff-pulse
            transition-colors duration-150
            focus-visible:ring-2 focus-visible:ring-rose-400
            focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
          "
          aria-label="Call bluff on the last play"
        >
          CALL BLUFF 🫵
        </button>
      )}
    </div>
  );
}
