"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Player {
  id: string;
  name: string;
}

interface GamePlayer {
  playerId: string;
  team: number;
  player: Player;
}

interface GameFormProps {
  game?: {
    id: string;
    playedAt: string;
    team1Score: number;
    team2Score: number;
    players: GamePlayer[];
  };
}

export default function GameForm({ game }: GameFormProps) {
  const router = useRouter();
  const isEditing = !!game;

  const [players, setPlayers] = useState<Player[]>([]);
  const [playedAt, setPlayedAt] = useState(() => {
    if (game?.playedAt) {
      const date = new Date(game.playedAt);
      const offset = date.getTimezoneOffset() * 60000;
      const localDate = new Date(date.getTime() - offset);
      return localDate.toISOString().slice(0, 16);
    }
    // Get current local time for datetime-local input
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    const localNow = new Date(now.getTime() - offset);
    return localNow.toISOString().slice(0, 16);
  });
  const [team1Score, setTeam1Score] = useState(game?.team1Score?.toString() || "0");
  const [team2Score, setTeam2Score] = useState(game?.team2Score?.toString() || "0");
  const [team1Players, setTeam1Players] = useState<string[]>(
    game?.players.filter((p) => p.team === 1).map((p) => p.playerId) || []
  );
  const [team2Players, setTeam2Players] = useState<string[]>(
    game?.players.filter((p) => p.team === 2).map((p) => p.playerId) || []
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingPlayers, setLoadingPlayers] = useState(true);

  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        const response = await fetch("/api/players");
        const data = await response.json();
        setPlayers(data);
      } catch (error) {
        console.error("Error fetching players:", error);
      } finally {
        setLoadingPlayers(false);
      }
    };

    fetchPlayers();
  }, []);

  const handlePlayerToggle = (playerId: string, team: 1 | 2) => {
    if (team === 1) {
      if (team1Players.includes(playerId)) {
        setTeam1Players(team1Players.filter((id) => id !== playerId));
      } else {
        // Remove from team 2 if present
        setTeam2Players(team2Players.filter((id) => id !== playerId));
        setTeam1Players([...team1Players, playerId]);
      }
    } else {
      if (team2Players.includes(playerId)) {
        setTeam2Players(team2Players.filter((id) => id !== playerId));
      } else {
        // Remove from team 1 if present
        setTeam1Players(team1Players.filter((id) => id !== playerId));
        setTeam2Players([...team2Players, playerId]);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (team1Players.length === 0 || team2Players.length === 0) {
      setError("Both teams must have at least one player");
      return;
    }

    setLoading(true);

    try {
      const url = isEditing ? `/api/games/${game.id}` : "/api/games";
      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playedAt,
          team1Score: parseInt(team1Score, 10),
          team2Score: parseInt(team2Score, 10),
          team1Players,
          team2Players,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to save game");
        return;
      }

      router.push("/admin/games");
      router.refresh();
    } catch {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getPlayerTeam = (playerId: string): 0 | 1 | 2 => {
    if (team1Players.includes(playerId)) return 1;
    if (team2Players.includes(playerId)) return 2;
    return 0;
  };

  if (loadingPlayers) {
    return <div className="text-gray-500">Loading players...</div>;
  }

  if (players.length === 0) {
    return (
      <div className="text-gray-500">
        No players available.{" "}
        <a href="/admin/players/new" className="text-blue-600 hover:underline">
          Add players first
        </a>
        .
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
          {error}
        </div>
      )}

      <div>
        <label
          htmlFor="playedAt"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Date & Time
        </label>
        <input
          type="datetime-local"
          id="playedAt"
          value={playedAt}
          onChange={(e) => setPlayedAt(e.target.value)}
          className="w-full max-w-xs px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          disabled={loading}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Team 1 */}
        <div className="border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-800">Team 1</h3>
            <div className="flex items-center gap-2">
              <label htmlFor="team1Score" className="text-sm text-gray-900">
                Score:
              </label>
              <select
                id="team1Score"
                value={team1Score}
                onChange={(e) => setTeam1Score(e.target.value)}
                className="w-16 px-2 py-1 border border-gray-300 rounded-md text-center focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <option key={num} value={num}>
                    {num}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            {players.map((player) => {
              const playerTeam = getPlayerTeam(player.id);
              const isInTeam1 = playerTeam === 1;
              const isInTeam2 = playerTeam === 2;

              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => handlePlayerToggle(player.id, 1)}
                  disabled={loading}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                    isInTeam1
                      ? "bg-blue-100 text-blue-800 border-2 border-blue-500"
                      : isInTeam2
                      ? "bg-gray-100 text-gray-400"
                      : "bg-gray-50 hover:bg-blue-50 text-gray-700"
                  }`}
                >
                  {player.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Team 2 */}
        <div className="border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-800">Team 2</h3>
            <div className="flex items-center gap-2">
              <label htmlFor="team2Score" className="text-sm text-gray-900">
                Score:
              </label>
              <select
                id="team2Score"
                value={team2Score}
                onChange={(e) => setTeam2Score(e.target.value)}
                className="w-16 px-2 py-1 border border-gray-300 rounded-md text-center focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <option key={num} value={num}>
                    {num}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            {players.map((player) => {
              const playerTeam = getPlayerTeam(player.id);
              const isInTeam1 = playerTeam === 1;
              const isInTeam2 = playerTeam === 2;

              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => handlePlayerToggle(player.id, 2)}
                  disabled={loading}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                    isInTeam2
                      ? "bg-green-100 text-green-800 border-2 border-green-500"
                      : isInTeam1
                      ? "bg-gray-100 text-gray-400"
                      : "bg-gray-50 hover:bg-green-50 text-gray-700"
                  }`}
                >
                  {player.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? "Saving..." : isEditing ? "Update Game" : "Register Game"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          disabled={loading}
          className="bg-gray-200 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
