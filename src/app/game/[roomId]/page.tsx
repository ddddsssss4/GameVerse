import GameClient from "./GameClient";

interface PageProps {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ name?: string; players?: string }>;
}

export default async function GamePage({ params, searchParams }: PageProps) {
  const { roomId } = await params;
  const { name = "", players = "6" } = await searchParams;
  const playerCount = Math.min(8, Math.max(2, parseInt(players, 10) || 6));

  return (
    <GameClient roomId={roomId} initialName={name} playerCount={playerCount} />
  );
}
