"use client";

import { useEffect, useRef, useState, useCallback } from "react";

export interface RTKParticipant {
  id: string;
  name: string;
  videoTrack: MediaStreamTrack | null;
  audioTrack: MediaStreamTrack | null;
  videoEnabled: boolean;
  audioEnabled: boolean;
}

export interface RTKSelf {
  id: string;
  name: string;
  videoTrack: MediaStreamTrack | null;
  audioTrack: MediaStreamTrack | null;
  videoEnabled: boolean;
  audioEnabled: boolean;
}

export interface UseRTKRoomReturn {
  /** Remote participants keyed by participant ID */
  participants: Map<string, RTKParticipant>;
  /** Local user's own media */
  self: RTKSelf | null;
  isReady: boolean;
  error: string | null;
  toggleVideo: () => Promise<void>;
  toggleAudio: () => Promise<void>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Meeting = any;

export function useRTKRoom(
  roomId: string,
  playerName: string,
): UseRTKRoomReturn {
  const meetingRef = useRef<Meeting>(null);
  const [participants, setParticipants] = useState<Map<string, RTKParticipant>>(
    new Map(),
  );
  const [self, setSelf] = useState<RTKSelf | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Build a plain object from an RTK participant
  const extractParticipant = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (p: any): RTKParticipant => ({
      id: p.id,
      name: p.name,
      videoTrack: p.videoTrack ?? null,
      audioTrack: p.audioTrack ?? null,
      videoEnabled: p.videoEnabled ?? false,
      audioEnabled: p.audioEnabled ?? false,
    }),
    [],
  );

  const refreshParticipants = useCallback(() => {
    const m = meetingRef.current;
    if (!m) return;
    const map = new Map<string, RTKParticipant>();
    // RTKParticipantMap is iterable
    for (const [id, p] of m.participants.joined) {
      map.set(id, extractParticipant(p));
    }
    setParticipants(new Map(map));
  }, [extractParticipant]);

  const refreshSelf = useCallback(() => {
    const m = meetingRef.current;
    if (!m) return;
    const s = m.self;
    setSelf({
      id: s.id,
      name: s.name,
      videoTrack: s.videoTrack ?? null,
      audioTrack: s.audioTrack ?? null,
      videoEnabled: s.videoEnabled ?? false,
      audioEnabled: s.audioEnabled ?? false,
    });
  }, []);

  useEffect(() => {
    if (!roomId || !playerName) return;

    let cancelled = false;

    async function init() {
      try {
        // 1. Get auth token from our API route
        const res = await fetch("/api/rtk/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roomId, playerName }),
        });

        if (!res.ok) {
          const { error: e } = (await res.json()) as { error: string };
          throw new Error(e ?? `HTTP ${res.status}`);
        }

        const { authToken } = (await res.json()) as { authToken: string };

        if (cancelled) return;

        // 2. Initialize the RealtimeKit Core SDK
        // The package's default export is the Client class
        const RTKClient = (await import("@cloudflare/realtimekit")).default;

        const meeting: Meeting = await RTKClient.init({
          authToken,
          defaults: { audio: true, video: true },
        });

        if (cancelled) {
          meeting.leave?.();
          return;
        }

        meetingRef.current = meeting;

        // 3. Subscribe to participant events
        meeting.participants.joined.on(
          "participantJoined",
          refreshParticipants,
        );
        meeting.participants.joined.on("participantLeft", refreshParticipants);
        meeting.participants.joined.on("update", refreshParticipants);

        // Self events
        meeting.self.on("update", refreshSelf);
        meeting.self.on("mediaUpdate", refreshSelf);

        // 4. Join the meeting room
        await meeting.join();

        if (cancelled) {
          meeting.leave?.();
          return;
        }

        refreshParticipants();
        refreshSelf();
        setIsReady(true);
      } catch (err) {
        if (!cancelled) {
          console.error("[useRTKRoom]", err);
          setError(
            err instanceof Error ? err.message : "Video call setup failed",
          );
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      if (meetingRef.current) {
        try {
          meetingRef.current.leave?.();
        } catch {
          // ignore cleanup errors
        }
        meetingRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, playerName]);

  const toggleVideo = useCallback(async () => {
    const m = meetingRef.current;
    if (!m) return;
    if (m.self.videoEnabled) {
      await m.self.disableVideo();
    } else {
      await m.self.enableVideo();
    }
    refreshSelf();
  }, [refreshSelf]);

  const toggleAudio = useCallback(async () => {
    const m = meetingRef.current;
    if (!m) return;
    if (m.self.audioEnabled) {
      await m.self.disableAudio();
    } else {
      await m.self.enableAudio();
    }
    refreshSelf();
  }, [refreshSelf]);

  return { participants, self, isReady, error, toggleVideo, toggleAudio };
}
