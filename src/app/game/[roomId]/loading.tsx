export default function GameLoading() {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "transparent",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "32px",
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
          boxShadow:
            "0 0 40px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.08)",
        }}
        aria-hidden="true"
      >
        ♠
      </div>

      {/* Static text — no JS needed */}
      <p
        style={{
          fontFamily: "var(--font-inter, sans-serif)",
          fontSize: "12px",
          letterSpacing: "0.22em",
          color: "#6f6f6f",
          textTransform: "uppercase",
          margin: 0,
        }}
      >
        Joining room
      </p>
    </div>
  );
}
