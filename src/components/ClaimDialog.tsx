"use client";

import { useEffect, useRef } from "react";
import type { Rank } from "@/types/game";

const ALL_RANKS: Rank[] = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
];

export interface ClaimDialogProps {
  selectedCount: number;
  onConfirm: (rank: Rank) => void;
  onCancel: () => void;
}

export function ClaimDialog({
  selectedCount,
  onConfirm,
  onCancel,
}: ClaimDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Trap focus inside dialog and close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", handleKey);

    // Auto-focus the first rank button
    const firstBtn = dialogRef.current?.querySelector(
      "button",
    ) as HTMLButtonElement | null;
    firstBtn?.focus();

    return () => document.removeEventListener("keydown", handleKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(0, 0, 0, 0.85)", backdropFilter: "blur(12px)" }}
    >
      {/* Backdrop click */}
      <div className="absolute inset-0" onClick={onCancel} aria-hidden="true" />

      {/* Dialog panel */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="claim-dialog-title"
        className="relative panel p-8 w-full max-w-[340px]"
      >
        <h2
          id="claim-dialog-title"
          className="text-white font-bold text-lg text-center mb-1 font-mono tracking-widest uppercase"
        >
          {selectedCount} Card{selectedCount !== 1 ? "s" : ""}
        </h2>
        <p className="text-[#6f6f6f] text-[11px] uppercase tracking-widest text-center mb-6">
          What rank do you claim?
        </p>

        {/* Rank grid — 5 columns (2 rows of 5 + last row of 3) */}
        <div className="grid grid-cols-5 gap-2.5 mb-6">
          {ALL_RANKS.map((rank) => (
            <button
              key={rank}
              onClick={() => onConfirm(rank)}
              className="
                py-3 rounded-lg font-bold text-sm text-[#bebebe]
                bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)]
                hover:bg-white hover:text-black hover:border-white
                active:bg-[#e8e8e8]
                transition-all duration-150
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f0f0f]
              "
              aria-label={`Claim rank ${rank}`}
            >
              {rank}
            </button>
          ))}
        </div>

        <button
          onClick={onCancel}
          className="
            w-full py-3 rounded-xl text-[#6f6f6f] text-[11px] uppercase tracking-widest font-bold
            hover:text-white hover:bg-[rgba(255,255,255,0.05)]
            transition-colors duration-150
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f0f0f]
          "
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
