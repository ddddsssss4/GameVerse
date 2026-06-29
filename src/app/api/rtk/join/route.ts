import { NextRequest, NextResponse } from "next/server";

const CF_API = "https://api.cloudflare.com/client/v4";

// In-memory fallback for local dev (single process, no KV needed).
const globalForRTK = globalThis as unknown as {
  devMeetingCache: Map<string, Promise<string>> | undefined;
};
const devMeetingCache =
  globalForRTK.devMeetingCache ?? new Map<string, Promise<string>>();
if (process.env.NODE_ENV !== "production") {
  globalForRTK.devMeetingCache = devMeetingCache;
}

async function rtkPost(
  path: string,
  body: object,
  apiToken: string,
  accountId: string,
): Promise<Record<string, unknown>> {
  const res = await fetch(
    `${CF_API}/accounts/${accountId}/realtime/kit/${path}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify(body),
    },
  );

  // RTK API returns { success: boolean, data: {...} }
  const payload = (await res.json()) as {
    success: boolean;
    data?: Record<string, unknown>;
    errors?: unknown[];
  };

  if (!res.ok || !payload.success) {
    throw new Error(
      `RTK API /${path} → ${res.status}: ${JSON.stringify(payload.errors ?? payload)}`,
    );
  }

  return payload.data ?? {};
}

export async function POST(req: NextRequest) {
  const { roomId, playerName } = (await req.json()) as {
    roomId: string;
    playerName: string;
  };

  const accountId = process.env.RTK_ACCOUNT_ID;
  const appId = process.env.RTK_APP_ID;
  const apiToken = process.env.RTK_API_TOKEN;
  const presetName = process.env.RTK_PRESET_NAME ?? "group_call_host";

  if (!accountId || !appId || !apiToken) {
    return NextResponse.json(
      {
        error:
          "RealtimeKit not configured. Add RTK_ACCOUNT_ID, RTK_APP_ID, and RTK_API_TOKEN to your environment.",
      },
      { status: 503 },
    );
  }

  try {
    // ── 1. Get or create the RTK meeting for this bluff room ────────────────
    let meetingId: string | undefined;

    // Production: use Cloudflare KV to persist meeting IDs across Workers
    try {
      const { getCloudflareContext } = await import("@opennextjs/cloudflare");
      const ctx = await getCloudflareContext();
      // KV binding is optional — only present if wrangler.jsonc defines it
      const kv = (ctx.env as { RTK_MEETINGS?: KVNamespace }).RTK_MEETINGS;
      if (kv) {
        const cached = await kv.get(`room:${roomId}`);
        if (cached) {
          meetingId = cached;
        } else {
          const meeting = await rtkPost(
            `${appId}/meetings`,
            { title: `bluff-${roomId}` },
            apiToken,
            accountId,
          );
          meetingId = meeting.id as string;
          await kv.put(`room:${roomId}`, meetingId, {
            expirationTtl: 86_400 * 7, // 7 days
          });
        }
      }
    } catch {
      // KV not available in local dev — fall through
    }

    // Local dev fallback: in-memory Map (single process)
    if (!meetingId) {
      if (!devMeetingCache.has(roomId)) {
        const meetingPromise = rtkPost(
          `${appId}/meetings`,
          { title: `bluff-${roomId}` },
          apiToken,
          accountId,
        )
          .then((meeting) => meeting.id as string)
          .catch((err) => {
            devMeetingCache.delete(roomId);
            throw err;
          });
        devMeetingCache.set(roomId, meetingPromise);
      }
      meetingId = await devMeetingCache.get(roomId)!;
    }

    // ── 2. Add participant → get their auth token ───────────────────────────
    const participant = await rtkPost(
      `${appId}/meetings/${meetingId}/participants`,
      {
        name: playerName,
        preset_name: presetName,
        // Stable ID prevents duplicate participants on page refresh
        // Append a UUID so multiple users with the SAME name in the same room don't collide
        custom_participant_id: `${roomId}::${playerName}::${crypto.randomUUID()}`,
      },
      apiToken,
      accountId,
    );

    return NextResponse.json({
      authToken: participant.token as string,
      meetingId,
    });
  } catch (err) {
    console.error("[RTK join]", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
