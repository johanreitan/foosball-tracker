"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

interface Game {
  id: string;
  playedAt: string;
  team1Score: number;
  team2Score: number;
  players: GamePlayer[];
}

export default function GamesPage() {
  const router = useRouter();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetchGames();
  }, []);

  const fetchGames = async () => {
    try {
      const response = await fetch("/api/games");
      const data = await response.json();
      setGames(data);
    } catch (error) {
      console.error("Error fetching games:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this game?")) {
      return;
    }

    setDeleting(id);
    try {
      const response = await fetch(`/api/games/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setGames(games.filter((g) => g.id !== id));
      }
    } catch (error) {
      console.error("Error deleting game:", error);
    } finally {
      setDeleting(null);
    }
  };

  const getTeamPlayers = (game: Game, team: number): string => {
    return game.players
      .filter((p) => p.team === team)
      .map((p) => p.player.name)
      .join(", ");
  };

  const getWinner = (game: Game): "team1" | "team2" => {
    return game.team1Score > game.team2Score ? "team1" : "team2";
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-900">Loading games...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Games</h1>
        <Link
          href="/admin/games/new"
          className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
        >
          Register Game
        </Link>
      </div>

      {games.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-6 text-center text-gray-900">
          No games yet. Register your first game!
        </div>
      ) : (
        <div className="space-y-4">
          {games.map((game) => {
            const winner = getWinner(game);
            return (
              <div
                key={game.id}
                className="bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="text-sm text-gray-900 mb-2">
                      {new Date(game.playedAt).toLocaleDateString()}{" "}
                      {new Date(game.playedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                    <div className="grid grid-cols-3 gap-4 items-center">
                      {/* Team 1 */}
                      <div
                        className={`text-right ${
                          winner === "team1" ? "font-bold" : ""
                        }`}
                      >
                        <div className="text-sm text-gray-900 mb-1">Team 1</div>
                        <div className="text-gray-800">
                          {getTeamPlayers(game, 1)}
                        </div>
                      </div>

                      {/* Score */}
                      <div className="text-center">
                        <div
                          className={`text-2xl font-bold ${
                            winner === "team1" ? "text-blue-600" : "text-green-600"
                          }`}
                        >
                          <span
                            className={winner === "team1" ? "text-blue-600" : ""}
                          >
                            {game.team1Score}
                          </span>
                          <span className="mx-2 text-gray-400">-</span>
                          <span
                            className={winner === "team2" ? "text-green-600" : ""}
                          >
                            {game.team2Score}
                          </span>
                        </div>
                      </div>

                      {/* Team 2 */}
                      <div
                        className={`text-left ${
                          winner === "team2" ? "font-bold" : ""
                        }`}
                      >
                        <div className="text-sm text-gray-900 mb-1">Team 2</div>
                        <div className="text-gray-800">
                          {getTeamPlayers(game, 2)}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="ml-4 flex flex-col gap-2">
                    <button
                      onClick={() => router.push(`/admin/games/${game.id}`)}
                      className="text-blue-600 hover:text-blue-900 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(game.id)}
                      disabled={deleting === game.id}
                      className="text-red-600 hover:text-red-900 text-sm disabled:opacity-50"
                    >
                      {deleting === game.id ? "..." : "Delete"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
