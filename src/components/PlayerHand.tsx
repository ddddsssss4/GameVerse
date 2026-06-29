"use client"

import type { Card as CardType } from "@/types/game"
import { Card } from "./Card"

export interface PlayerHandProps {
  cards: CardType[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
  disabled?: boolean
}

export function PlayerHand({
  cards,
  selectedIds,
  onToggle,
  disabled = false,
}: PlayerHandProps) {
  return (
    <div className="w-full flex flex-col items-center">
      {/* Label */}
      <p className="text-white/40 text-xs mb-2 text-center">
        Your hand ({cards.length} card{cards.length !== 1 ? "s" : ""})
        {disabled && (
          <span className="ml-2 text-white/20">· Waiting for your turn</span>
        )}
      </p>

      {/* Cards row */}
      <div
        role="group"
        aria-label={`Your hand — ${cards.length} cards`}
        className="flex items-end justify-center overflow-x-auto pb-2 px-2"
        style={{ maxWidth: "100%" }}
      >
        {cards.length === 0 ? (
          <p className="text-white/20 text-sm italic py-6">No cards in hand</p>
        ) : (
          cards.map((card, i) => {
            const isSelected = selectedIds.has(card.id)
            return (
              <div
                key={card.id}
                className="transition-transform duration-150"
                style={{
                  marginLeft: i === 0 ? 0 : "-14px",
                  // Selected cards pop above everything
                  zIndex: isSelected ? 200 + i : i,
                  position: "relative",
                }}
              >
                <Card
                  card={card}
                  selected={isSelected}
                  onClick={() => onToggle(card.id)}
                  disabled={disabled}
                  size="md"
                />
              </div>
            )
          })
        )}
      </div>

      {/* Selection hint */}
      {!disabled && cards.length > 0 && (
        <p className="text-white/20 text-[11px] mt-1 text-center">
          {selectedIds.size === 0
            ? "Tap cards to select them"
            : `${selectedIds.size} card${selectedIds.size !== 1 ? "s" : ""} selected`}
        </p>
      )}
    </div>
  )
}
