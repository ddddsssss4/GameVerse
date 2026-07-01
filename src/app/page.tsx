"use client";

import { useState, useCallback, useRef, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useAudio } from "@/components/AudioProvider";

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
  const { isMuted, toggleMute } = useAudio();

  const [createName, setCreateName]     = useState("");
  const [playerCount, setPlayerCount]   = useState(4);
  const [joinName, setJoinName]         = useState("");
  const [joinRoomId, setJoinRoomId]     = useState("");
  const [createError, setCreateError]   = useState("");
  const [joinError, setJoinError]       = useState("");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionPhrase, setTransitionPhrase] = useState("");
  const typewriterRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function runTypewriter(full: string, onDone: () => void) {
    let i = 0;
    setTransitionPhrase("");
    if (typewriterRef.current) clearInterval(typewriterRef.current);
    typewriterRef.current = setInterval(() => {
      i++;
      setTransitionPhrase(full.slice(0, i));
      if (i >= full.length) {
        clearInterval(typewriterRef.current!);
        setTimeout(onDone, 400);
      }
    }, 42);
  }

  const handleCreate = useCallback(() => {
    const name = createName.trim();
    if (!name) { setCreateError("Please enter your name"); return; }
    const url = `/game/${generateRoomId()}?name=${encodeURIComponent(name)}&players=${playerCount}`;
    setIsTransitioning(true);
    runTypewriter("Configuring your room...", () => router.push(url));
  }, [createName, playerCount, router]);

  const handleJoin = useCallback(() => {
    const name = joinName.trim();
    const room = joinRoomId.trim().toUpperCase();
    if (!name) { setJoinError("Please enter your name"); return; }
    if (!room) { setJoinError("Please enter a room code"); return; }
    const url = `/game/${room}?name=${encodeURIComponent(name)}`;
    setIsTransitioning(true);
    runTypewriter("Finding your table...", () => router.push(url));
  }, [joinName, joinRoomId, router]);

  const onEnterCreate = (e: KeyboardEvent) => { if (e.key === "Enter") handleCreate(); };
  const onEnterJoin   = (e: KeyboardEvent) => { if (e.key === "Enter") handleJoin(); };

  return (
    <>
      {/* ── Transition overlay ── */}
      {isTransitioning && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "#090909",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "32px",
            animation: "fade-in 0.25s ease both",
          }}
        >
          {/* Rotating card */}
          <div
            style={{
              width: "80px",
              height: "112px",
              background: "#0f0f0f",
              border: "1px solid rgba(255,255,255,0.18)",
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "36px",
              color: "rgba(255,255,255,0.7)",
              animation: "card-spin 1.1s cubic-bezier(.45,.05,.55,.95) infinite",
              boxShadow: "0 0 40px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.08)",
            }}
            aria-hidden="true"
          >
            ♠
          </div>

          {/* Typewriter text */}
          <div style={{ textAlign: "center", minHeight: "28px" }}>
            <p
              style={{
                fontFamily: "var(--font-inter, sans-serif)",
                fontSize: "12px",
                letterSpacing: "0.22em",
                color: "#6f6f6f",
                textTransform: "uppercase",
              }}
            >
              {transitionPhrase}
              <span
                style={{
                  display: "inline-block",
                  width: "1px",
                  height: "12px",
                  background: "#6f6f6f",
                  marginLeft: "2px",
                  verticalAlign: "middle",
                  animation: "blink 0.8s step-end infinite",
                }}
              />
            </p>
          </div>
        </div>
      )}

    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 16px",
        animation: "fade-in 0.5s cubic-bezier(.22,.61,.36,1) both",
        position: "relative",
      }}
    >
      {/* ── Audio Toggle ── */}
      <button
        onClick={toggleMute}
        style={{
          position: "absolute",
          top: "24px",
          right: "24px",
          background: "transparent",
          border: "1px solid rgba(255,255,255,0.15)",
          color: "#fff",
          borderRadius: "50%",
          width: "44px",
          height: "44px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          zIndex: 10,
        }}
        aria-label={isMuted ? "Unmute Music" : "Mute Music"}
        title={isMuted ? "Unmute Music" : "Mute Music"}
      >
        {isMuted ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
        )}
      </button>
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
    </>
  );
}
