"use client";

import { useState, useCallback, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";

function generateRoomId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "";
  for (let i = 0; i < 6; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

const S = {
  panelTitle: {
    fontFamily: "var(--font-inter, sans-serif)",
    fontSize: "11px",
    fontWeight: 500,
    letterSpacing: "0.22em",
    color: "#6f6f6f",
    textTransform: "uppercase" as const,
    textAlign: "center" as const,
    marginBottom: "20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
  },
  diamond: {
    color: "#454545",
  },
  errorText: {
    color: "#f87171",
    fontSize: "12px",
    fontFamily: "var(--font-inter, sans-serif)",
  },
  footerText: {
    marginTop: "40px",
    fontFamily: "var(--font-inter, sans-serif)",
    fontSize: "11px",
    letterSpacing: "0.12em",
    color: "#454545",
    textAlign: "center" as const,
    textTransform: "uppercase" as const,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
  },
  dot: { color: "#2b2b2b" },
};

export default function Home() {
  const router = useRouter();

  const [createName, setCreateName]     = useState("");
  const [playerCount, setPlayerCount]   = useState(4);
  const [joinName, setJoinName]         = useState("");
  const [joinRoomId, setJoinRoomId]     = useState("");
  const [createError, setCreateError]   = useState("");
  const [joinError, setJoinError]       = useState("");

  const handleCreate = useCallback(() => {
    const name = createName.trim();
    if (!name) { setCreateError("Please enter your name"); return; }
    router.push(`/game/${generateRoomId()}?name=${encodeURIComponent(name)}&players=${playerCount}`);
  }, [createName, playerCount, router]);

  const handleJoin = useCallback(() => {
    const name = joinName.trim();
    const room = joinRoomId.trim().toUpperCase();
    if (!name) { setJoinError("Please enter your name"); return; }
    if (!room) { setJoinError("Please enter a room code"); return; }
    router.push(`/game/${room}?name=${encodeURIComponent(name)}`);
  }, [joinName, joinRoomId, router]);

  const onEnterCreate = (e: KeyboardEvent) => { if (e.key === "Enter") handleCreate(); };
  const onEnterJoin   = (e: KeyboardEvent) => { if (e.key === "Enter") handleJoin(); };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 16px",
        animation: "fade-in 0.5s cubic-bezier(.22,.61,.36,1) both",
      }}
    >
      {/* ── Hero ── */}
      <div style={{ marginBottom: "48px", textAlign: "center", userSelect: "none" }}>
        {/* Spade icon with B */}
        <div style={{ marginBottom: "16px" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "44px",
              height: "44px",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: "50%",
              fontSize: "20px",
              color: "#ffffff",
            }}
            aria-hidden="true"
          >
            ♠
          </span>
        </div>

        {/* BLUFF logo */}
        <h1
          style={{
            fontFamily: "var(--font-playfair, serif)",
            fontSize: "clamp(64px, 13vw, 108px)",
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: "#ffffff",
            lineHeight: 1,
            margin: "0 0 16px 0",
          }}
        >
          BLUFF
        </h1>

        {/* Tagline */}
        <p
          style={{
            fontFamily: "var(--font-inter, sans-serif)",
            fontSize: "11px",
            fontWeight: 400,
            letterSpacing: "0.45em",
            color: "#6f6f6f",
            textTransform: "uppercase",
            margin: 0,
          }}
        >
          The Card Game of Lies
        </p>
      </div>

      {/* ── Panels ── */}
      <div style={{ width: "100%", maxWidth: "400px", display: "flex", flexDirection: "column", gap: "10px" }}>

        {/* ── Create a Room ── */}
        <section
          style={{
            background: "#0f0f0f",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "18px",
            padding: "28px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.55)",
          }}
        >
          <h2 style={S.panelTitle}>
            <span aria-hidden="true" style={S.diamond}>✦</span>
            Create a Room
            <span aria-hidden="true" style={S.diamond}>✦</span>
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <input
              id="create-name"
              type="text"
              placeholder="Your name"
              value={createName}
              onChange={(e) => { setCreateName(e.target.value); setCreateError(""); }}
              onKeyDown={onEnterCreate}
              maxLength={24}
              autoComplete="nickname"
              aria-label="Your name for the new room"
              className="input-field"
            />

            {/* Player count */}
            <div>
              <p style={{ fontFamily: "var(--font-inter, sans-serif)", fontSize: "11px", color: "#6f6f6f", marginBottom: "10px", letterSpacing: "0.04em" }}>
                Number of players
              </p>
              <div role="group" aria-label="Number of players" style={{ display: "flex", gap: "6px" }}>
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPlayerCount(n)}
                    aria-pressed={playerCount === n}
                    style={{
                      flex: 1,
                      height: "40px",
                      border: playerCount === n ? "1px solid rgba(255,255,255,0.80)" : "1px solid rgba(255,255,255,0.08)",
                      borderRadius: "10px",
                      background: playerCount === n ? "#ffffff" : "transparent",
                      color: playerCount === n ? "#000000" : "#6f6f6f",
                      fontSize: "13px",
                      fontWeight: playerCount === n ? 600 : 400,
                      cursor: "pointer",
                      fontFamily: "var(--font-inter, sans-serif)",
                      transition: "all 180ms cubic-bezier(.22,.61,.36,1)",
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {createError && <p role="alert" style={S.errorText}>{createError}</p>}

            <button id="create-room-btn" onClick={handleCreate} className="btn-primary">
              Create Room
            </button>
          </div>
        </section>

        {/* ── OR divider ── */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "4px" }}>
          <div style={{ flex: 1, height: "1px", background: "rgba(255,255,255,0.06)" }} />
          <span style={{ fontFamily: "var(--font-inter, sans-serif)", color: "#454545", fontSize: "11px", letterSpacing: "0.2em", textTransform: "uppercase" }}>
            or
          </span>
          <div style={{ flex: 1, height: "1px", background: "rgba(255,255,255,0.06)" }} />
        </div>

        {/* ── Join a Room ── */}
        <section
          style={{
            background: "#0f0f0f",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "18px",
            padding: "28px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.55)",
          }}
        >
          <h2 style={S.panelTitle}>
            <span aria-hidden="true" style={S.diamond}>✦</span>
            Join a Room
            <span aria-hidden="true" style={S.diamond}>✦</span>
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <input
              id="join-room-code"
              type="text"
              placeholder="Room code (e.g. AB3K7X)"
              value={joinRoomId}
              onChange={(e) => { setJoinRoomId(e.target.value.toUpperCase()); setJoinError(""); }}
              onKeyDown={onEnterJoin}
              maxLength={6}
              autoComplete="off"
              spellCheck={false}
              aria-label="Room code to join"
              className="input-field"
              style={{ fontFamily: "monospace", letterSpacing: "0.22em" }}
            />
            <input
              id="join-name"
              type="text"
              placeholder="Your name"
              value={joinName}
              onChange={(e) => { setJoinName(e.target.value); setJoinError(""); }}
              onKeyDown={onEnterJoin}
              maxLength={24}
              autoComplete="nickname"
              aria-label="Your name for joining the room"
              className="input-field"
            />

            {joinError && <p role="alert" style={S.errorText}>{joinError}</p>}

            <button id="join-room-btn" onClick={handleJoin} className="btn-secondary">
              Join Room
            </button>
          </div>
        </section>
      </div>

      {/* ── Footer ── */}
      <p style={S.footerText}>
        <span>2–6 Players</span>
        <span style={S.dot}>·</span>
        <span>No Account Needed</span>
        <span style={S.dot}>·</span>
        <span>~10 Minute Games</span>
      </p>
    </main>
  );
}
