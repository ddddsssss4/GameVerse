"use client";

import { useEffect, useRef } from "react";
import type { RTKParticipant, RTKSelf } from "@cloudflare/realtimekit-react";

interface PlayerVideoTileProps {
  /** Either a remote participant or the local self */
  participant: RTKParticipant | RTKSelf;
  /** Whether this tile is highlighted (current turn) */
  isCurrentTurn?: boolean;
  /** Whether this is the local player's tile */
  isMe?: boolean;
  /** Card count badge — optional, shown in top-right */
  cardCount?: number;
  /** Size variant */
  size?: "sm" | "md";
}

export function PlayerVideoTile({
  participant,
  isCurrentTurn = false,
  isMe = false,
  cardCount,
  size = "md",
}: PlayerVideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Wire the MediaStreamTrack into the <video> element whenever it changes
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const tracks: MediaStreamTrack[] = [];
    if (participant.videoTrack && participant.videoEnabled) {
      tracks.push(participant.videoTrack);
    }
    if (participant.audioTrack && participant.audioEnabled) {
      tracks.push(participant.audioTrack);
    }

    if (tracks.length > 0) {
      el.srcObject = new MediaStream(tracks);
    } else {
      el.srcObject = null;
    }

    return () => {
      if (el.srcObject) el.srcObject = null;
    };
  }, [
    participant.videoTrack,
    participant.videoEnabled,
    participant.audioTrack,
    participant.audioEnabled,
  ]);

  const sizeClasses =
    size === "sm" ? "w-28 h-20 text-xs" : "w-36 h-24 sm:w-48 sm:h-32 text-sm";

  const initial = (participant.name?.[0] ?? "?").toUpperCase();
  const hasVideo = participant.videoEnabled && participant.videoTrack;

  return (
    <div
      className={`
        relative rounded-xl overflow-hidden flex-shrink-0
        bg-[#0f0f0f] border
        transition-all duration-300
        ${sizeClasses}
        ${
          isCurrentTurn
            ? "border-white shadow-[0_4px_16px_rgba(255,255,255,0.1)] ring-1 ring-white/50"
            : "border-[rgba(255,255,255,0.08)]"
        }
      `}
      role="group"
      aria-label={`${participant.name}${isMe ? " (you)" : ""}`}
    >
      {/* Video feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isMe} // always mute self to avoid echo; remote audio is handled by RTK
        className={`absolute inset-0 w-full h-full object-cover ${hasVideo ? "opacity-100" : "opacity-0"}`}
        aria-hidden="true"
      />

      {/* Avatar fallback (shown when camera is off) */}
      {!hasVideo && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#161616]">
          <span
            className="text-white/40 font-bold text-lg select-none"
            style={{ fontFamily: "var(--font-playfair, serif)" }}
            aria-hidden="true"
          >
            {initial}
          </span>
        </div>
      )}

      {/* Card count badge */}
      {cardCount !== undefined && (
        <div className="absolute top-1.5 right-1.5 bg-black text-white text-[9px] font-mono px-1.5 py-0.5 rounded-full border border-white/20 leading-none shadow-md">
          {cardCount} Cards
        </div>
      )}

      {/* Bottom bar: name + mic/cam status */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center gap-1.5 px-2 py-1.5 bg-gradient-to-t from-black/90 to-transparent">
        {/* Mic indicator */}
        <span
          className={`flex items-center justify-center ${participant.audioEnabled ? "text-white" : "text-[#454545]"}`}
          title={participant.audioEnabled ? "Mic on" : "Muted"}
          aria-label={participant.audioEnabled ? "Microphone on" : "Muted"}
        >
          {participant.audioEnabled ? (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
          )}
        </span>

        {/* Name */}
        <span className="flex-1 text-[#bebebe] text-[10px] truncate font-medium uppercase tracking-wider leading-none">
          {participant.name}
        </span>

        {/* "You" badge */}
        {isMe && (
          <span className="bg-white text-black text-[8px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded-sm leading-none">
            You
          </span>
        )}

        {/* Current turn indicator */}
        {isCurrentTurn && (
          <span
            className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"
            aria-label="Current turn"
          />
        )}
      </div>
    </div>
  );
}
