"use client";

import type { LastPlay } from "@/types/game";
import { Card } from "./Card";

export interface CenterPileProps {
  count: number;
  lastPlay: LastPlay | null;
  canCallBluff: boolean;
  onCallBluff: () => void;
  canPass?: boolean;
  onPass?: () => void;
}

export function CenterPile({
  count,
  lastPlay,
  canCallBluff,
  onCallBluff,
  canPass = false,
  onPass,
}: CenterPileProps) {
  return (
    <div className="flex flex-col items-center gap-5" aria-label="Center pile">
      {/* Visual card stack */}
      {count === 0 ? (
        <div
          className="w-[80px] h-[112px] rounded-xl border border-dashed border-[rgba(255,255,255,0.15)] flex items-center justify-center bg-[rgba(255,255,255,0.02)]"
          aria-label="Empty pile"
        >
          <span className="text-[#454545] text-[11px] uppercase tracking-widest text-center leading-tight">
            EMPTY
          </span>
        </div>
      ) : (
        <div
          className="relative w-[80px] h-[112px]"
          aria-label={`${count} cards in the pile`}
        >
          {/* Bottom layer */}
          <div
            className="absolute inset-0"
            style={{ transform: "rotate(-4deg) translate(-5px, -3px)" }}
            aria-hidden="true"
          >
            <Card faceDown size="lg" />
          </div>
          {/* Middle layer */}
          <div
            className="absolute inset-0"
            style={{ transform: "rotate(2.5deg) translate(3px, -2px)" }}
            aria-hidden="true"
          >
            <Card faceDown size="lg" />
          </div>
          {/* Top layer */}
          <div
            className="absolute inset-0"
            style={{ transform: "rotate(-1deg)" }}
            aria-hidden="true"
          >
            <Card faceDown size="lg" />
          </div>
          {/* Count badge */}
          <div
            className="absolute -top-3 -right-3 bg-white text-black text-[10px] font-bold min-w-[24px] h-[24px] px-1 rounded-full flex items-center justify-center shadow-md z-10 border border-white"
            aria-hidden="true"
          >
            {count > 99 ? "99+" : count}
          </div>
        </div>
      )}

      {/* Last play description */}
      {lastPlay ? (
        <div className="text-center">
          <p className="text-[#6f6f6f] text-[11px] uppercase tracking-widest leading-relaxed">
            <span className="text-white font-bold">
              {lastPlay.playerName}
            </span>
            {" played "}
            <br />
            <span className="text-white font-bold text-[13px]">
              {lastPlay.claimedCount}&nbsp;{lastPlay.claimedRank}
              {lastPlay.claimedCount !== 1 ? "s" : ""}
            </span>
          </p>
        </div>
      ) : (
        <p className="text-[#454545] text-[11px] uppercase tracking-widest text-center">
          NO PLAYS YET
        </p>
      )}

      {/* Call Bluff + Pass buttons */}
      {(canCallBluff || canPass) && (
        <div className="flex items-center gap-3 mt-1">
          {canCallBluff && (
            <button
              onClick={onCallBluff}
              className="btn-secondary text-[11px]"
              style={{
                borderColor: "rgba(255,255,255,0.4)",
                color: "#ffffff",
                padding: "0 24px",
                width: "auto",
              }}
              aria-label="Call bluff on the last play"
            >
              Call Bluff
            </button>
          )}
          {canPass && onPass && (
            <button
              onClick={onPass}
              className="btn-secondary text-[11px]"
              style={{
                borderColor: "rgba(255,255,255,0.2)",
                color: "#6f6f6f",
                padding: "0 24px",
                width: "auto",
              }}
              aria-label="Pass your turn"
            >
              Pass
            </button>
          )}
        </div>
      )}
    </div>
  );
}
