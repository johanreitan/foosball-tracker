"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Player {
  id: string;
  name: string;
  elo: number;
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

interface PlayerStats {
  id: string;
  name: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  winRate: number;
}

export default function AdminDashboard() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [playersRes, gamesRes] = await Promise.all([
          fetch("/api/players"),
          fetch("/api/games"),
        ]);
        const playersData = await playersRes.json();
        const gamesData = await gamesRes.json();
        setPlayers(playersData);
        setGames(gamesData);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const calculatePlayerStats = (): PlayerStats[] => {
    const stats: Map<string, PlayerStats> = new Map();

    // Initialize stats for all players
    players.forEach((player) => {
      stats.set(player.id, {
        id: player.id,
        name: player.name,
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        winRate: 0,
      });
    });

    // Calculate stats from games
    games.forEach((game) => {
      const team1Wins = game.team1Score > game.team2Score;
      const team2Wins = game.team2Score > game.team1Score;

      game.players.forEach((gp) => {
        const playerStats = stats.get(gp.playerId);
        if (playerStats) {
          playerStats.gamesPlayed++;
          if ((gp.team === 1 && team1Wins) || (gp.team === 2 && team2Wins)) {
            playerStats.wins++;
          } else {
            playerStats.losses++;
          }
        }
      });
    });

    // Calculate win rates
    stats.forEach((playerStats) => {
      if (playerStats.gamesPlayed > 0) {
        playerStats.winRate = Math.round(
          (playerStats.wins / playerStats.gamesPlayed) * 100
        );
      }
    });

    // Sort by win rate (descending), then by games played (descending)
    return Array.from(stats.values())
      .filter((p) => p.gamesPlayed > 0)
      .sort((a, b) => {
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        return b.gamesPlayed - a.gamesPlayed;
      });
  };

  const recentGames = games.slice(0, 5);
  const playerStats = calculatePlayerStats();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-900">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm text-gray-900 uppercase tracking-wide">
            Total Players
          </div>
          <div className="text-3xl font-bold text-gray-800 mt-2">
            {players.length}
          </div>
          <Link
            href="/admin/players"
            className="text-sm text-blue-600 hover:underline mt-2 inline-block"
          >
            View all players
          </Link>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm text-gray-900 uppercase tracking-wide">
            Total Games
          </div>
          <div className="text-3xl font-bold text-gray-800 mt-2">
            {games.length}
          </div>
          <Link
            href="/admin/games"
            className="text-sm text-blue-600 hover:underline mt-2 inline-block"
          >
            View all games
          </Link>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm text-gray-900 uppercase tracking-wide">
            Quick Actions
          </div>
          <div className="mt-3 space-y-2">
            <Link
              href="/admin/games/new"
              className="block w-full bg-blue-600 text-white text-center py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm"
            >
              Register Game
            </Link>
            <Link
              href="/admin/players/new"
              className="block w-full bg-gray-200 text-gray-700 text-center py-2 px-4 rounded-md hover:bg-gray-300 transition-colors text-sm"
            >
              Add Player
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ELO Rankings */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="font-semibold text-gray-800">ELO Rankings</h2>
          </div>
          {players.length === 0 ? (
            <div className="p-6 text-gray-900 text-center">
              No players yet
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {players
                .sort((a, b) => b.elo - a.elo)
                .slice(0, 10)
                .map((player, index) => (
                  <div
                    key={player.id}
                    className="px-6 py-3 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          index === 0
                            ? "bg-yellow-100 text-yellow-700"
                            : index === 1
                            ? "bg-gray-100 text-gray-900"
                            : index === 2
                            ? "bg-orange-100 text-orange-700"
                            : "bg-gray-50 text-gray-900"
                        }`}
                      >
                        {index + 1}
                      </span>
                      <span className="font-medium text-gray-800">
                        {player.name}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-gray-800">
                        {player.elo}
                      </div>
                      <div className="text-xs text-gray-900">ELO rating</div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Win Rate Leaderboard */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="font-semibold text-gray-800">Win Rate</h2>
          </div>
          {playerStats.length === 0 ? (
            <div className="p-6 text-gray-900 text-center">
              No games played yet
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {playerStats.slice(0, 10).map((player, index) => (
                <div
                  key={player.id}
                  className="px-6 py-3 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        index === 0
                          ? "bg-yellow-100 text-yellow-700"
                          : index === 1
                          ? "bg-gray-100 text-gray-900"
                          : index === 2
                          ? "bg-orange-100 text-orange-700"
                          : "bg-gray-50 text-gray-900"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="font-medium text-gray-800">
                      {player.name}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-800">
                      {player.winRate}% win rate
                    </div>
                    <div className="text-xs text-gray-900">
                      {player.wins}W - {player.losses}L ({player.gamesPlayed}{" "}
                      games)
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Games */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="font-semibold text-gray-800">Recent Games</h2>
            <Link
              href="/admin/games"
              className="text-sm text-blue-600 hover:underline"
            >
              View all
            </Link>
          </div>
          {recentGames.length === 0 ? (
            <div className="p-6 text-gray-900 text-center">No games yet</div>
          ) : (
            <div className="divide-y divide-gray-200">
              {recentGames.map((game) => {
                const team1Players = game.players
                  .filter((p) => p.team === 1)
                  .map((p) => p.player.name)
                  .join(", ");
                const team2Players = game.players
                  .filter((p) => p.team === 2)
                  .map((p) => p.player.name)
                  .join(", ");
                const winner =
                  game.team1Score > game.team2Score
                    ? "team1"
                    : game.team2Score > game.team1Score
                    ? "team2"
                    : "tie";

                return (
                  <div key={game.id} className="px-6 py-3">
                    <div className="text-xs text-gray-900 mb-1">
                      {new Date(game.playedAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span
                        className={`flex-1 text-right ${
                          winner === "team1" ? "font-semibold" : ""
                        }`}
                      >
                        {team1Players}
                      </span>
                      <span className="mx-3 font-bold text-gray-900">
                        {game.team1Score} - {game.team2Score}
                      </span>
                      <span
                        className={`flex-1 text-left ${
                          winner === "team2" ? "font-semibold" : ""
                        }`}
                      >
                        {team2Players}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
