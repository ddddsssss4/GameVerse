"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import type { Card as CardType } from "@/types/game";
import { Card } from "./Card";
import { useAudio } from "@/components/AudioProvider";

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
  const { playBluffCatch } = useAudio();

  const [flippedIndices, setFlippedIndices] = useState<Set<number>>(new Set());

  const handleDismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    tlRef.current?.kill();
    onDone();
  }, [onDone]);

  useEffect(() => {
    let audioTimer: ReturnType<typeof setTimeout>;
    
    if (event.wasBluff) {
      audioTimer = setTimeout(() => {
        playBluffCatch();
      }, 1300);
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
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

    gsap.set(overlayRef.current, { opacity: 0 });
    gsap.set(titleRef.current, { opacity: 0, y: -24 });
    gsap.set(resultRef.current, { opacity: 0, scale: 0.95, y: 12 });

    const validCardEls = cardRefs.current.filter(Boolean) as HTMLDivElement[];
    if (validCardEls.length > 0) {
      gsap.set(validCardEls, { scale: 0.5, opacity: 0, y: 36 });
    }

    const tl = gsap.timeline();
    tlRef.current = tl;

    tl.to(overlayRef.current, {
      opacity: 1,
      duration: 0.5,
      ease: "power2.out",
    });

    tl.to(
      titleRef.current,
      { opacity: 1, y: 0, duration: 0.6, ease: "expo.out" },
      "-=0.2",
    );

    if (validCardEls.length > 0) {
      tl.to(
        validCardEls,
        {
          scale: 1,
          opacity: 1,
          y: 0,
          stagger: 0.1,
          duration: 0.7,
          ease: "expo.out",
        },
        "-=0.4",
      );
    }

    tl.to({}, { duration: 0.4 });

    event.cards.forEach((_, i) => {
      const cardEl = cardRefs.current[i];
      if (!cardEl) return;

      const position = i === 0 ? undefined : "-=0.1";

      tl.to(cardEl, { scaleX: 0, duration: 0.3, ease: "power2.in" }, position);

      tl.call(() => {
        setFlippedIndices((prev) => {
          const next = new Set(prev);
          next.add(i);
          return next;
        });
      });

      tl.to(cardEl, { scaleX: 1, duration: 0.3, ease: "power2.out" });
    });

    tl.to({}, { duration: 0.4 });
    tl.to(resultRef.current, {
      opacity: 1,
      scale: 1,
      y: 0,
      duration: 0.6,
      ease: "expo.out",
    });

    tl.to({}, { duration: 3.0 });
    tl.call(() => {
      if (!dismissedRef.current) {
        dismissedRef.current = true;
        onDone();
      }
    });

    return () => {
      tl.kill();
      if (audioTimer) clearTimeout(audioTimer);
    };
  }, [event.cards]);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 cursor-pointer"
      style={{ background: "rgba(9,9,9,0.92)", backdropFilter: "blur(12px)" }}
      onClick={handleDismiss}
      role="alertdialog"
      aria-live="assertive"
      aria-label={
        event.wasBluff
          ? `Bluff! ${event.loserName} picks up ${event.pileCount} cards.`
          : `Honest play. ${event.loserName} picks up ${event.pileCount} cards.`
      }
    >
      <div
        className="flex flex-col items-center gap-8 max-w-lg w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title */}
        <div ref={titleRef}>
          <h2
            className="text-4xl text-white tracking-widest text-center uppercase"
            style={{ fontFamily: "var(--font-playfair, serif)" }}
          >
            Bluff Called
          </h2>
        </div>

        {/* Revealed cards */}
        <div className="flex flex-wrap justify-center gap-4">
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
          className="text-center px-8 py-6 panel min-w-[280px]"
          style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.15)" }}
        >
          <p
            className="text-[14px] uppercase tracking-widest font-bold mb-3"
            style={{ color: event.wasBluff ? "#ffffff" : "#ffffff" }}
          >
            {event.wasBluff ? "It was a Bluff." : "Honest play."}
          </p>
          <p className="text-[#6f6f6f] text-[13px] tracking-widest uppercase">
            <span className="text-white font-bold">
              {event.loserName}
            </span>
            {" picks up "}
            <span className="text-white font-bold">
              {event.pileCount}
            </span>
            {" card"}
            {event.pileCount !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Dismiss hint */}
        <p className="text-[#454545] text-[11px] uppercase tracking-widest mt-4">Tap anywhere to continue</p>
      </div>
    </div>
  );
}
