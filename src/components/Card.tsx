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
    width: "44px",
    height: "64px",
    rank: "text-[10px]",
    suitCorner: "text-[8px]",
    suitCenter: "text-[20px]",
    cornerPad: "top-1 left-1",
    cornerPadBR: "bottom-1 right-1",
  },
  md: {
    width: "64px",
    height: "90px",
    rank: "text-[13px]",
    suitCorner: "text-[10px]",
    suitCenter: "text-[28px]",
    cornerPad: "top-1.5 left-1.5",
    cornerPadBR: "bottom-1.5 right-1.5",
  },
  lg: {
    width: "80px",
    height: "112px",
    rank: "text-base",
    suitCorner: "text-xs",
    suitCenter: "text-[40px]",
    cornerPad: "top-2 left-2",
    cornerPadBR: "bottom-2 right-2",
  },
} as const;

// ── Component ───────────────────────────────────────────────────────────────

export interface CardProps {
  card?: CardType;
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
  
  const dimensionStyle = {
    width: s.width,
    height: s.height,
    flexShrink: 0 as const,
  };

  // The glassy effect the user loved: dark semi-transparent background with a blur filter
  const glassClasses = "bg-[#0f0f0f]/60 backdrop-blur-md";

  // ── Face-down ──
  if (faceDown) {
    return (
      <div
        className={`rounded-lg shadow-[0_4px_16px_rgba(0,0,0,0.6)] border border-[rgba(255,255,255,0.15)] ${glassClasses} relative overflow-hidden flex items-center justify-center`}
        style={dimensionStyle}
        aria-hidden="true"
      >
        <div className="absolute inset-1 border border-white/5 rounded-md flex items-center justify-center">
           <span 
              className="text-white/20" 
              style={{ 
                fontFamily: "var(--font-playfair, serif)", 
                fontSize: size === "sm" ? "16px" : size === "lg" ? "32px" : "24px" 
              }}
           >
              ♠
           </span>
        </div>
      </div>
    );
  }

  if (!card) return null;

  const symbol = SUIT_SYMBOLS[card.suit];
  const suitColor = isRedSuit(card.suit) ? "#c9184a" : "#ffffff";

  // ── Card face content ──
  const faceContent = (
    <>
      {/* Top-left pip */}
      <div
        className={`absolute ${s.cornerPad} flex flex-col items-center leading-none pointer-events-none`}
        style={{ color: suitColor }}
        aria-hidden="true"
      >
        <span className={`${s.rank} font-bold leading-tight font-mono`}>{card.rank}</span>
        <span className={`${s.suitCorner} leading-tight mt-0.5`}>{symbol}</span>
      </div>

      {/* Center suit */}
      <div
        className={`absolute inset-0 flex items-center justify-center ${s.suitCenter} select-none pointer-events-none opacity-[0.85]`}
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
        <span className={`${s.rank} font-bold leading-tight font-mono`}>{card.rank}</span>
        <span className={`${s.suitCorner} leading-tight mt-0.5`}>{symbol}</span>
      </div>
    </>
  );

  const sharedClasses = `
    ${glassClasses} border border-[rgba(255,255,255,0.15)] shadow-[0_4px_16px_rgba(0,0,0,0.6)] rounded-lg
    relative overflow-hidden select-none
    transition-all duration-200 ease-out
    ${selected ? "-translate-y-4 ring-1 ring-white/60 shadow-[0_8px_32px_rgba(255,255,255,0.25)] bg-[#161616]/80" : ""}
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
          hover:scale-[1.03] hover:border-[rgba(255,255,255,0.25)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.8)]
          focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#090909]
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
