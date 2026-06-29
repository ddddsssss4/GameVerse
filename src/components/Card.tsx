"use client";

import type { Card as CardType, Suit } from "@/types/game";

// ── Suit symbols & helpers ──────────────────────────────────────────────────

const SUIT_SYMBOLS: Record<Suit, string> = {
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
  spades: "♠",
};

function isRedSuit(suit: Suit): boolean {
  return suit === "hearts" || suit === "diamonds";
}

// ── Size tokens ─────────────────────────────────────────────────────────────

const SIZES = {
  sm: {
    width: "40px",
    height: "56px",
    rank: "text-[9px]",
    suitCorner: "text-[7px]",
    suitCenter: "text-[18px]",
    cornerPad: "top-0.5 left-0.5",
    cornerPadBR: "bottom-0.5 right-0.5",
  },
  md: {
    width: "56px",
    height: "78px",
    rank: "text-xs",
    suitCorner: "text-[9px]",
    suitCenter: "text-2xl",
    cornerPad: "top-1 left-1",
    cornerPadBR: "bottom-1 right-1",
  },
  lg: {
    width: "72px",
    height: "100px",
    rank: "text-sm",
    suitCorner: "text-[10px]",
    suitCenter: "text-3xl",
    cornerPad: "top-1 left-1",
    cornerPadBR: "bottom-1 right-1",
  },
} as const;

// ── Component ───────────────────────────────────────────────────────────────

export interface CardProps {
  card: CardType;
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  faceDown?: boolean;
}

export function Card({
  card,
  selected = false,
  onClick,
  disabled = false,
  size = "md",
  faceDown = false,
}: CardProps) {
  const s = SIZES[size];
  const symbol = SUIT_SYMBOLS[card.suit];
  const suitColor = isRedSuit(card.suit) ? "var(--card-red)" : "#1a1a2e";

  const dimensionStyle = {
    width: s.width,
    height: s.height,
    flexShrink: 0 as const,
  };

  // ── Face-down ──
  if (faceDown) {
    return (
      <div
        className="card-back rounded-lg"
        style={dimensionStyle}
        aria-hidden="true"
      />
    );
  }

  // ── Card face content ──
  const faceContent = (
    <>
      {/* Top-left pip */}
      <div
        className={`absolute ${s.cornerPad} flex flex-col items-center leading-none pointer-events-none`}
        style={{ color: suitColor }}
        aria-hidden="true"
      >
        <span className={`${s.rank} font-bold leading-tight`}>{card.rank}</span>
        <span className={`${s.suitCorner} leading-tight`}>{symbol}</span>
      </div>

      {/* Center suit */}
      <div
        className={`absolute inset-0 flex items-center justify-center ${s.suitCenter} select-none pointer-events-none`}
        style={{ color: suitColor }}
        aria-hidden="true"
      >
        {symbol}
      </div>

      {/* Bottom-right pip (rotated 180°) */}
      <div
        className={`absolute ${s.cornerPadBR} flex flex-col items-center leading-none rotate-180 pointer-events-none`}
        style={{ color: suitColor }}
        aria-hidden="true"
      >
        <span className={`${s.rank} font-bold leading-tight`}>{card.rank}</span>
        <span className={`${s.suitCorner} leading-tight`}>{symbol}</span>
      </div>
    </>
  );

  const sharedClasses = `
    bg-white border border-gray-200 shadow-sm rounded-lg
    relative overflow-hidden select-none
    transition-all duration-150 ease-out
    ${selected ? "-translate-y-2 ring-2 ring-emerald-400 shadow-lg shadow-emerald-500/30" : ""}
    ${disabled ? "opacity-60 cursor-not-allowed" : ""}
  `;

  if (onClick) {
    return (
      <button
        onClick={disabled ? undefined : onClick}
        disabled={disabled}
        aria-label={`${card.rank} of ${card.suit}${selected ? " (selected)" : ""}`}
        aria-pressed={selected}
        className={`
          ${sharedClasses}
          cursor-pointer
          hover:scale-105 hover:shadow-md
          focus-visible:ring-2 focus-visible:ring-emerald-400
          focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
        `}
        style={dimensionStyle}
      >
        {faceContent}
      </button>
    );
  }

  return (
    <div
      role="img"
      aria-label={`${card.rank} of ${card.suit}`}
      className={sharedClasses}
      style={dimensionStyle}
    >
      {faceContent}
    </div>
  );
}
