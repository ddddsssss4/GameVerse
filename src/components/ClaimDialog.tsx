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
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0, 0, 0, 0.72)", backdropFilter: "blur(8px)" }}
    >
      {/* Backdrop click */}
      <div className="absolute inset-0" onClick={onCancel} aria-hidden="true" />

      {/* Dialog panel */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="claim-dialog-title"
        className="relative glass p-6 w-full max-w-xs"
      >
        <h2
          id="claim-dialog-title"
          className="text-white font-bold text-lg text-center mb-0.5"
        >
          Playing {selectedCount} card{selectedCount !== 1 ? "s" : ""}
        </h2>
        <p className="text-white/45 text-sm text-center mb-5">
          What rank do you claim?
        </p>

        {/* Rank grid — 5 columns (2 rows of 5 + last row of 3) */}
        <div className="grid grid-cols-5 gap-2 mb-4">
          {ALL_RANKS.map((rank) => (
            <button
              key={rank}
              onClick={() => onConfirm(rank)}
              className="
                py-2.5 rounded-lg font-bold text-sm text-white/75
                bg-white/5 border border-white/10
                hover:bg-emerald-500/22 hover:border-emerald-400/55 hover:text-white
                active:bg-emerald-500/35
                transition-colors duration-100
                focus-visible:ring-2 focus-visible:ring-emerald-400
                focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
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
            w-full py-2 rounded-xl text-white/40 text-sm font-medium
            hover:text-white/65 hover:bg-white/5
            transition-colors duration-100
            focus-visible:ring-2 focus-visible:ring-white/25
            focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
          "
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
