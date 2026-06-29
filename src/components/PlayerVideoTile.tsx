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
    size === "sm" ? "w-24 h-16 text-xs" : "w-32 h-20 sm:w-36 sm:h-24 text-sm";

  const initial = (participant.name?.[0] ?? "?").toUpperCase();
  const hasVideo = participant.videoEnabled && participant.videoTrack;

  return (
    <div
      className={`
        relative rounded-xl overflow-hidden flex-shrink-0
        bg-white/5 border
        transition-all duration-300
        ${sizeClasses}
        ${
          isCurrentTurn
            ? "border-emerald-400 shadow-lg shadow-emerald-500/30 ring-1 ring-emerald-400/50"
            : "border-white/10"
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
        <div className="absolute inset-0 flex items-center justify-center bg-white/5">
          <span
            className="text-white/60 font-bold text-lg select-none"
            aria-hidden="true"
          >
            {initial}
          </span>
        </div>
      )}

      {/* Card count badge */}
      {cardCount !== undefined && (
        <div className="absolute top-1 right-1 bg-black/60 text-white/80 text-[10px] font-mono px-1.5 py-0.5 rounded-full leading-none">
          🎴{cardCount}
        </div>
      )}

      {/* Bottom bar: name + mic/cam status */}
      <div className="absolute bottom-0 left-0 right-0 flex items-center gap-1 px-1.5 py-1 bg-gradient-to-t from-black/80 to-transparent">
        {/* Mic indicator */}
        <span
          className={`text-[10px] leading-none ${participant.audioEnabled ? "text-emerald-400" : "text-white/30"}`}
          title={participant.audioEnabled ? "Mic on" : "Muted"}
          aria-label={participant.audioEnabled ? "Microphone on" : "Muted"}
        >
          {participant.audioEnabled ? "🎙" : "🔇"}
        </span>

        {/* Name */}
        <span className="flex-1 text-white/90 text-[10px] truncate font-medium leading-none">
          {participant.name}
        </span>

        {/* "You" badge */}
        {isMe && (
          <span className="bg-emerald-500/30 text-emerald-300 text-[9px] px-1 py-0.5 rounded-full leading-none">
            You
          </span>
        )}

        {/* Current turn indicator */}
        {isCurrentTurn && (
          <span
            className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"
            aria-label="Current turn"
          />
        )}
      </div>
    </div>
  );
}
