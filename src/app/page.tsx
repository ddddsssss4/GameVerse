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

export default function Home() {
  const router = useRouter();

  const [createName, setCreateName] = useState("");
  const [playerCount, setPlayerCount] = useState(4);
  const [joinName, setJoinName] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");
  const [createError, setCreateError] = useState("");
  const [joinError, setJoinError] = useState("");

  const handleCreate = useCallback(() => {
    const name = createName.trim();
    if (!name) {
      setCreateError("Please enter your name");
      return;
    }
    const roomId = generateRoomId();
    router.push(`/game/${roomId}?name=${encodeURIComponent(name)}&players=${playerCount}`);
  }, [createName, playerCount, router]);

  const handleJoin = useCallback(() => {
    const name = joinName.trim();
    const room = joinRoomId.trim().toUpperCase();
    if (!name) {
      setJoinError("Please enter your name");
      return;
    }
    if (!room) {
      setJoinError("Please enter a room code");
      return;
    }
    router.push(`/game/${room}?name=${encodeURIComponent(name)}`);
  }, [joinName, joinRoomId, router]);

  const onEnterCreate = (e: KeyboardEvent) => { if (e.key === "Enter") handleCreate(); };
  const onEnterJoin   = (e: KeyboardEvent) => { if (e.key === "Enter") handleJoin(); };

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center px-4 py-16 animate-fade-in"
      style={{ position: "relative" }}
    >
      {/* ── Hero ── */}
      <div className="mb-12 text-center select-none">
        {/* Spade icon */}
        <div
          className="text-3xl mb-4 text-white/90"
          aria-hidden="true"
          style={{ fontFamily: "serif", letterSpacing: "0.04em" }}
        >
          ♠
        </div>

        <h1
          style={{
            fontFamily: "var(--font-playfair, serif)",
            fontSize: "clamp(72px, 14vw, 120px)",
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: "#ffffff",
            lineHeight: 1,
            marginBottom: "20px",
          }}
        >
          BLUFF
        </h1>

        <p
          style={{
            fontFamily: "var(--font-inter, sans-serif)",
            fontSize: "11px",
            fontWeight: 400,
            letterSpacing: "0.45em",
            color: "var(--text-muted)",
            textTransform: "uppercase",
          }}
        >
          The Card Game of Lies
        </p>
      </div>

      {/* ── Panels ── */}
      <div className="w-full" style={{ maxWidth: "400px", display: "flex", flexDirection: "column", gap: "12px" }}>

        {/* Create a Room */}
        <section className="panel" style={{ padding: "28px" }}>
          <h2
            style={{
              fontFamily: "var(--font-inter, sans-serif)",
              fontSize: "11px",
              fontWeight: 500,
              letterSpacing: "0.22em",
              color: "var(--text-muted)",
              textTransform: "uppercase",
              textAlign: "center",
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "10px",
            }}
          >
            <span aria-hidden="true" style={{ color: "var(--text-disabled)" }}>✦</span>
            Create a Room
            <span aria-hidden="true" style={{ color: "var(--text-disabled)" }}>✦</span>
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

            {/* Player count picker */}
            <div>
              <p
                style={{
                  fontFamily: "var(--font-inter, sans-serif)",
                  fontSize: "11px",
                  color: "var(--text-muted)",
                  marginBottom: "10px",
                  letterSpacing: "0.04em",
                }}
              >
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
                      border: playerCount === n
                        ? "1px solid rgba(255,255,255,0.80)"
                        : "1px solid var(--border)",
                      borderRadius: "10px",
                      background: playerCount === n ? "#ffffff" : "transparent",
                      color: playerCount === n ? "#000000" : "var(--text-muted)",
                      fontSize: "13px",
                      fontWeight: playerCount === n ? 600 : 400,
                      cursor: "pointer",
                      fontFamily: "var(--font-inter, sans-serif)",
                      transition: `all var(--duration-btn) var(--ease-out)`,
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {createError && (
              <p role="alert" style={{ color: "#f87171", fontSize: "13px" }}>{createError}</p>
            )}

            <button id="create-room-btn" onClick={handleCreate} className="btn-primary">
              Create Room
            </button>
          </div>
        </section>

        {/* Divider */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "0 4px" }}>
          <div style={{ flex: 1, height: "1px", background: "var(--border)" }} />
          <span style={{ color: "var(--text-disabled)", fontSize: "11px", letterSpacing: "0.2em", textTransform: "uppercase" }}>
            or
          </span>
          <div style={{ flex: 1, height: "1px", background: "var(--border)" }} />
        </div>

        {/* Join a Room */}
        <section className="panel" style={{ padding: "28px" }}>
          <h2
            style={{
              fontFamily: "var(--font-inter, sans-serif)",
              fontSize: "11px",
              fontWeight: 500,
              letterSpacing: "0.22em",
              color: "var(--text-muted)",
              textTransform: "uppercase",
              textAlign: "center",
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "10px",
            }}
          >
            <span aria-hidden="true" style={{ color: "var(--text-disabled)" }}>✦</span>
            Join a Room
            <span aria-hidden="true" style={{ color: "var(--text-disabled)" }}>✦</span>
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
              style={{ fontFamily: "monospace", letterSpacing: "0.22em", textTransform: "uppercase" }}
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

            {joinError && (
              <p role="alert" style={{ color: "#f87171", fontSize: "13px" }}>{joinError}</p>
            )}

            <button id="join-room-btn" onClick={handleJoin} className="btn-secondary">
              Join Room
            </button>
          </div>
        </section>
      </div>

      {/* ── Footer ── */}
      <p
        style={{
          marginTop: "40px",
          fontFamily: "var(--font-inter, sans-serif)",
          fontSize: "11px",
          letterSpacing: "0.12em",
          color: "var(--text-disabled)",
          textAlign: "center",
          textTransform: "uppercase",
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <span>2–6 Players</span>
        <span style={{ color: "var(--border-hover)" }}>·</span>
        <span>No Account Needed</span>
        <span style={{ color: "var(--border-hover)" }}>·</span>
        <span>~10 Minute Games</span>
      </p>
    </main>
  );
}
