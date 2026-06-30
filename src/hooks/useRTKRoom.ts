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
      console.log(`[RTK] ▶ init() — roomId=${roomId} playerName=${playerName}`);
      try {
        // 1. Get auth token from our API route
        console.log("[RTK] 1/3 Fetching auth token from /api/rtk/join…");
        const res = await fetch("/api/rtk/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roomId, playerName }),
        });

        console.log(`[RTK] /api/rtk/join → HTTP ${res.status}`);

        if (!res.ok) {
          const body = await res.json() as { error: string };
          console.error("[RTK] /api/rtk/join error body:", body);
          throw new Error(body.error ?? `HTTP ${res.status}`);
        }

        const data = await res.json() as { authToken: string; meetingId?: string };
        console.log("[RTK] Got authToken (first 12 chars):", data.authToken?.slice(0, 12), "meetingId:", data.meetingId);

        if (cancelled) return;

        // 2. Initialize the RealtimeKit Client
        console.log("[RTK] 2/3 Calling initMeeting()…");
        const m = await initMeeting({
          authToken: data.authToken,
          defaults: { audio: true, video: false },
        });
        console.log("[RTK] initMeeting() returned:", m ? "RTKClient instance" : "null/undefined");

        if (cancelled) {
          m?.leave();
          return;
        }

        meetingRef.current = m;

        // 3. Join the meeting
        console.log("[RTK] 3/3 Calling m.join()…");
        await m?.join();
        console.log("[RTK] ✅ join() complete — isReady = true");

        if (cancelled) {
          m?.leave();
          meetingRef.current = null;
          return;
        }

        setIsReady(true);
      } catch (err) {
        if (!cancelled) {
          console.error("[RTK] ❌ init() failed:", err);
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

