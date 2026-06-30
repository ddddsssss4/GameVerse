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
              
              // Angle spread maxes out around 8 deg for small hands, tightly packed for large hands
              const angleStep = Math.max(1.5, Math.min(8, 30 / cards.length));
              const rotation = offsetFromCenter * angleStep;
              
              // Prevent extreme dropping for large hands by scaling the multiplier
              const dropMultiplier = Math.max(0.2, Math.min(1.5, 15 / cards.length));
              const translateY = Math.abs(offsetFromCenter) * Math.abs(offsetFromCenter) * dropMultiplier;
              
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
