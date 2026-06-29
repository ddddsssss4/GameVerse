"use client";

import { useState, useCallback, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";

function generateRoomId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // unambiguous chars only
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
    router.push(
      `/game/${roomId}?name=${encodeURIComponent(name)}&players=${playerCount}`,
    );
  }, [createName, playerCount, router]);

  const handleJoin = useCallback(() => {
    const name = joinName.trim();
    const room = joinRoomId.trim().toUpperCase();
    if (!name) {
      setJoinError("Please enter your name");
      return;
    }
    if (!room) {
      setJoinError("Please enter a room ID");
      return;
    }
    router.push(`/game/${room}?name=${encodeURIComponent(name)}`);
  }, [joinName, joinRoomId, router]);

  const onEnterCreate = (e: KeyboardEvent) => {
    if (e.key === "Enter") handleCreate();
  };

  const onEnterJoin = (e: KeyboardEvent) => {
    if (e.key === "Enter") handleJoin();
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
      {/* ── Hero title ── */}
      <div className="mb-14 text-center select-none">
        <h1
          className="text-8xl sm:text-9xl font-black tracking-widest text-white mb-4"
          style={{
            textShadow:
              "0 0 20px rgba(16,185,129,0.85), 0 0 60px rgba(16,185,129,0.45), 0 0 120px rgba(16,185,129,0.2)",
          }}
        >
          BLUFF
        </h1>
        <p className="text-emerald-400/65 text-base tracking-[0.35em] uppercase font-medium">
          The card game of lies
        </p>
      </div>

      {/* ── Panels ── */}
      <div className="w-full max-w-md flex flex-col gap-3">
        {/* Create */}
        <section className="glass p-6">
          <h2 className="text-white/90 font-semibold text-base mb-4 flex items-center gap-2">
            <span className="text-emerald-400 text-lg" aria-hidden="true">
              ✦
            </span>
            Create a Room
          </h2>
          <div className="flex flex-col gap-3">
            <input
              type="text"
              placeholder="Your name"
              value={createName}
              onChange={(e) => {
                setCreateName(e.target.value);
                setCreateError("");
              }}
              onKeyDown={onEnterCreate}
              maxLength={24}
              autoComplete="nickname"
              aria-label="Your name for the new room"
              className="
                w-full bg-white/5 border border-white/10 rounded-xl
                px-4 py-2.5 text-white placeholder:text-white/25
                focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400
                focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
                transition
              "
            />

            {/* Player count picker */}
            <div>
              <p className="text-white/40 text-xs mb-2">Number of players</p>
              <div
                className="flex gap-1.5"
                role="group"
                aria-label="Number of players"
              >
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPlayerCount(n)}
                    aria-pressed={playerCount === n}
                    className={`
                      flex-1 py-2 rounded-lg text-sm font-semibold transition
                      focus-visible:ring-2 focus-visible:ring-emerald-400
                      focus-visible:ring-offset-1 focus-visible:ring-offset-transparent
                      ${
                        playerCount === n
                          ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/25"
                          : "bg-white/5 text-white/40 hover:bg-white/10 hover:text-white/70 border border-white/10"
                      }
                    `}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {createError && (
              <p role="alert" className="text-rose-400 text-sm">
                {createError}
              </p>
            )}
            <button
              onClick={handleCreate}
              className="
                w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700
                text-white font-semibold py-2.5 rounded-xl
                transition
                focus-visible:ring-2 focus-visible:ring-emerald-400
                focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
              "
            >
              Create Room
            </button>
          </div>
        </section>

        {/* Divider */}
        <div className="relative flex items-center gap-3 px-2 my-1">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-white/30 text-sm font-medium">or</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Join */}
        <section className="glass p-6">
          <h2 className="text-white/90 font-semibold text-base mb-4 flex items-center gap-2">
            <span className="text-rose-400 text-lg" aria-hidden="true">
              ⟶
            </span>
            Join a Room
          </h2>
          <div className="flex flex-col gap-3">
            <input
              type="text"
              placeholder="Room code (e.g. AB3K7X)"
              value={joinRoomId}
              onChange={(e) => {
                setJoinRoomId(e.target.value.toUpperCase());
                setJoinError("");
              }}
              onKeyDown={onEnterJoin}
              maxLength={6}
              autoComplete="off"
              spellCheck={false}
              aria-label="Room code to join"
              className="
                w-full bg-white/5 border border-white/10 rounded-xl
                px-4 py-2.5 text-white placeholder:text-white/25
                font-mono tracking-[0.3em]
                focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400
                focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
                transition uppercase
              "
            />
            <input
              type="text"
              placeholder="Your name"
              value={joinName}
              onChange={(e) => {
                setJoinName(e.target.value);
                setJoinError("");
              }}
              onKeyDown={onEnterJoin}
              maxLength={24}
              autoComplete="nickname"
              aria-label="Your name for joining the room"
              className="
                w-full bg-white/5 border border-white/10 rounded-xl
                px-4 py-2.5 text-white placeholder:text-white/25
                focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400
                focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
                transition
              "
            />
            {joinError && (
              <p role="alert" className="text-rose-400 text-sm">
                {joinError}
              </p>
            )}
            <button
              onClick={handleJoin}
              className="
                w-full bg-white/8 hover:bg-white/12 active:bg-white/5
                border border-white/20 text-white font-semibold py-2.5 rounded-xl
                transition
                focus-visible:ring-2 focus-visible:ring-emerald-400
                focus-visible:ring-offset-2 focus-visible:ring-offset-transparent
              "
            >
              Join Room
            </button>
          </div>
        </section>
      </div>

      {/* Footer note */}
      <p className="mt-10 text-white/20 text-xs text-center">
        2–6 players · No account needed · ~10 minute games
      </p>
    </main>
  );
}
