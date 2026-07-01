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
      <p className="text-[#6f6f6f] text-[11px] uppercase tracking-widest mb-2 text-center">
        Your hand ({cards.length} card{cards.length !== 1 ? "s" : ""})
        {disabled && (
          <span className="ml-2 text-[#454545]">· Waiting for turn</span>
        )}
      </p>

      {/* Cards row (fanned out & glidable) */}
      <div
        role="group"
        aria-label={`Your hand — ${cards.length} cards`}
        className="w-full overflow-x-auto overflow-y-visible px-8 custom-scrollbar relative"
        style={{ perspective: "1000px" }}
      >
        <div 
          className="flex items-end justify-center min-w-max mx-auto py-12"
          style={{ width: "max-content" }}
        >
          {cards.length === 0 ? (
            <p className="text-[#454545] text-[13px] italic py-8">No cards in hand</p>
          ) : (
            cards.map((card, i) => {
              const isSelected = selectedIds.has(card.id);
              const centerIndex = (cards.length - 1) / 2;
              const offsetFromCenter = i - centerIndex;
              
              // Gentle rotation: max 20 degrees at the edges
              const rotation = offsetFromCenter * Math.min(3, 20 / Math.max(1, centerIndex));
              
              // Parabolic arc drop: never drop more than 24px vertically so cards don't vanish
              const maxDesiredDrop = 24;
              const a = Math.min(0.5, maxDesiredDrop / Math.max(1, centerIndex * centerIndex));
              const translateY = a * offsetFromCenter * offsetFromCenter;

              return (
                <div
                  key={card.id}
                  className="transition-transform duration-300 ease-out origin-bottom"
                  style={{
                    // Negative margin creates the overlap
                    marginLeft: i === 0 ? 0 : "-32px",
                    zIndex: isSelected ? 200 + i : i,
                    position: "relative",
                    transform: `rotate(${rotation}deg) translateY(${translateY}px) ${isSelected ? "translateY(-16px)" : ""}`,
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
      </div>

      {/* Selection hint */}
      {!disabled && cards.length > 0 && (
        <p className="text-[#6f6f6f] text-[11px] mt-2 text-center uppercase tracking-widest h-4">
          {selectedIds.size === 0
            ? "Tap cards to select"
            : <span className="text-white">{selectedIds.size} card{selectedIds.size !== 1 ? "s" : ""} selected</span>}
        </p>
      )}
    </div>
  )
}
