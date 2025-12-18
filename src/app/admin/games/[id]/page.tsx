"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import GameForm from "@/components/GameForm";

interface Player {
  id: string;
  name: string;
}

interface GamePlayer {
  playerId: string;
  team: number;
  player: Player;
}

interface Game {
  id: string;
  playedAt: string;
  team1Score: number;
  team2Score: number;
  players: GamePlayer[];
}

export default function EditGamePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchGame = async () => {
      try {
        const response = await fetch(`/api/games/${id}`);
        if (!response.ok) {
          if (response.status === 404) {
            setError("Game not found");
          } else {
            setError("Failed to load game");
          }
          return;
        }
        const data = await response.json();
        setGame(data);
      } catch {
        setError("An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchGame();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-900">Loading game...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-6 rounded-lg">
        <p>{error}</p>
        <button
          onClick={() => router.push("/admin/games")}
          className="mt-4 text-blue-600 hover:underline"
        >
          Back to Games
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Edit Game</h1>
      <div className="bg-white rounded-lg shadow p-6">
        {game && <GameForm game={game} />}
      </div>
    </div>
  );
}
