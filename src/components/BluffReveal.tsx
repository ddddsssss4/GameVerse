"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import type { Card as CardType } from "@/types/game";
import { Card } from "./Card";

export interface BluffRevealEvent {
  wasBluff: boolean;
  cards: CardType[];
  loserId: string;
  loserName: string;
  pileCount: number;
}

export interface BluffRevealProps {
  event: BluffRevealEvent;
  onDone: () => void;
}

export function BluffReveal({ event, onDone }: BluffRevealProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const dismissedRef = useRef(false);

  // Track which cards have been flipped to face-up during the reveal
  const [flippedIndices, setFlippedIndices] = useState<Set<number>>(new Set());

  const handleDismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    tlRef.current?.kill();
    onDone();
  }, [onDone]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      // Skip animation — reveal everything immediately, auto-dismiss after 2 s
      setFlippedIndices(new Set(event.cards.map((_, i) => i)));
      const timer = setTimeout(() => {
        if (!dismissedRef.current) {
          dismissedRef.current = true;
          onDone();
        }
      }, 2000);
      return () => clearTimeout(timer);
    }

    // ── GSAP timeline ─────────────────────────────────────────────────────────

    // Prime initial states (opacity / transform before animation begins)
    gsap.set(overlayRef.current, { opacity: 0 });
    gsap.set(titleRef.current, { opacity: 0, y: -24 });
    gsap.set(resultRef.current, { opacity: 0, scale: 0.85, y: 16 });

    const validCardEls = cardRefs.current.filter(Boolean) as HTMLDivElement[];
    if (validCardEls.length > 0) {
      gsap.set(validCardEls, { scale: 0.5, opacity: 0, y: 36 });
    }

    const tl = gsap.timeline();
    tlRef.current = tl;

    // Phase 1: overlay fades in
    tl.to(overlayRef.current, {
      opacity: 1,
      duration: 0.35,
      ease: "power2.out",
    });

    // Phase 2: "Bluff Called!" title drops in
    tl.to(
      titleRef.current,
      { opacity: 1, y: 0, duration: 0.4, ease: "back.out(1.7)" },
      "-=0.1",
    );

    // Phase 3: cards stagger in from below
    if (validCardEls.length > 0) {
      tl.to(
        validCardEls,
        {
          scale: 1,
          opacity: 1,
          y: 0,
          stagger: 0.08,
          duration: 0.5,
          ease: "back.out(1.7)",
        },
        "+=0.05",
      );
    }

    // Phase 4: pause before flip
    tl.to({}, { duration: 0.3 });

    // Phase 5: flip each card — scaleX → 0, swap content, scaleX → 1
    event.cards.forEach((_, i) => {
      const cardEl = cardRefs.current[i];
      if (!cardEl) return;

      // First card starts immediately; subsequent cards overlap slightly
      const position = i === 0 ? undefined : "-=0.08";

      // Squeeze to flat
      tl.to(cardEl, { scaleX: 0, duration: 0.22, ease: "power2.in" }, position);

      // At the midpoint (scaleX = 0), update React state so the face-up card renders
      tl.call(() => {
        setFlippedIndices((prev) => {
          const next = new Set(prev);
          next.add(i);
          return next;
        });
      });

      // Expand back to face-up
      tl.to(cardEl, { scaleX: 1, duration: 0.22, ease: "power2.out" });
    });

    // Phase 6: pause, then reveal result text
    tl.to({}, { duration: 0.65 });
    tl.to(resultRef.current, {
      opacity: 1,
      scale: 1,
      y: 0,
      duration: 0.45,
      ease: "back.out(1.5)",
    });

    // Phase 7: auto-dismiss after 2.5 s
    tl.to({}, { duration: 2.5 });
    tl.call(() => {
      if (!dismissedRef.current) {
        dismissedRef.current = true;
        onDone();
      }
    });

    return () => {
      tl.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const accentColor = event.wasBluff ? "#f43f5e" : "#10b981";

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 cursor-pointer"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(6px)" }}
      onClick={handleDismiss}
      role="alertdialog"
      aria-live="assertive"
      aria-label={
        event.wasBluff
          ? `Bluff! ${event.loserName} picks up ${event.pileCount} cards.`
          : `Honest play. ${event.loserName} picks up ${event.pileCount} cards.`
      }
    >
      {/* Inner container — click won't propagate to overlay dismiss */}
      <div
        className="flex flex-col items-center gap-6 max-w-lg w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title */}
        <div ref={titleRef}>
          <h2
            className="text-3xl font-black text-white tracking-wide text-center"
            style={{
              textShadow: `0 0 24px ${accentColor}99`,
            }}
          >
            🫵 Bluff Called!
          </h2>
        </div>

        {/* Revealed cards */}
        <div className="flex flex-wrap justify-center gap-3">
          {event.cards.map((card, i) => (
            <div
              key={card.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              style={{ transformOrigin: "center center" }}
            >
              <Card card={card} size="lg" faceDown={!flippedIndices.has(i)} />
            </div>
          ))}
        </div>

        {/* Result text */}
        <div
          ref={resultRef}
          className="text-center px-5 py-4 rounded-2xl"
          style={{
            background: `${accentColor}18`,
            border: `1px solid ${accentColor}40`,
          }}
        >
          <p
            className="font-black text-xl tracking-wide"
            style={{ color: accentColor }}
          >
            {event.wasBluff ? "It was a BLUFF! 🃏" : "Honest play! ✅"}
          </p>
          <p className="text-white/55 text-sm mt-1.5">
            <span className="text-white/80 font-semibold">
              {event.loserName}
            </span>
            {" picks up "}
            <span className="font-bold" style={{ color: accentColor }}>
              {event.pileCount}
            </span>
            {" card"}
            {event.pileCount !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Dismiss hint */}
        <p className="text-white/20 text-xs">Tap anywhere to continue</p>
      </div>
    </div>
  );
}
