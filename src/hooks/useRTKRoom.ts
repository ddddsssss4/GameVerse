"use client";

import { useEffect, useRef, useState } from "react";
import { useRealtimeKitClient } from "@cloudflare/realtimekit-react";
import type RTKClient from "@cloudflare/realtimekit";

export interface UseRTKRoomReturn {
  meeting: RTKClient | undefined;
  isReady: boolean;
  error: string | null;
}

export function useRTKRoom(
  roomId: string,
  playerName: string,
): UseRTKRoomReturn {
  const [meeting, initMeeting] = useRealtimeKitClient();
  // Keep a ref to the active meeting so the cleanup can call leave()
  const meetingRef = useRef<RTKClient | null | undefined>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

        // 2. Initialize the RealtimeKit Client
        const m = await initMeeting({
          authToken,
          defaults: { audio: true, video: false },
        });

        if (cancelled) {
          m?.leave();
          return;
        }

        meetingRef.current = m;

        // 3. Join the meeting
        await m?.join();

        if (cancelled) {
          m?.leave();
          meetingRef.current = null;
          return;
        }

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
      // Leave the meeting so we don't leave ghost participants in Cloudflare
      if (meetingRef.current) {
        try {
          meetingRef.current.leave();
        } catch {
          // ignore cleanup errors
        }
        meetingRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, playerName]);

  return { meeting, isReady, error };
}

