"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { generateFairMatchup, type Player } from "@/lib/matchmaking";

export default function QuickMatchPage() {
  const router = useRouter();
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [matchup, setMatchup] = useState<ReturnType<typeof generateFairMatchup> | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchPlayers();
  }, []);

  const fetchPlayers = async () => {
    try {
      const response = await fetch("/api/players");
      const data = await response.json();
      setPlayers(data);
    } catch (error) {
      console.error("Error fetching players:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlayerToggle = (playerId: string) => {
    if (selectedPlayers.includes(playerId)) {
      setSelectedPlayers(selectedPlayers.filter((id) => id !== playerId));
      setMatchup(null);
    } else {
      if (selectedPlayers.length < 4) {
        setSelectedPlayers([...selectedPlayers, playerId]);
        setMatchup(null);
      }
    }
  };

  const handleGenerateMatchup = () => {
    if (selectedPlayers.length !== 4) return;

    const selected = players.filter((p) => selectedPlayers.includes(p.id));
    const fairMatchup = generateFairMatchup(selected);
    setMatchup(fairMatchup);
  };

  const handleCreateGame = async () => {
    if (!matchup) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          team1Players: matchup.team1.map((p) => p.id),
          team2Players: matchup.team2.map((p) => p.id),
          team1Score: 0,
          team2Score: 0,
        }),
      });

      if (response.ok) {
        const game = await response.json();
        router.push(`/admin/games/${game.id}`);
      }
    } catch (error) {
      console.error("Error creating game:", error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-500">Loading players...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Quick Match</h1>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Select 4 Players
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {players.map((player) => {
            const isSelected = selectedPlayers.includes(player.id);
            const canSelect = selectedPlayers.length < 4 || isSelected;

            return (
              <button
                key={player.id}
                onClick={() => handlePlayerToggle(player.id)}
                disabled={!canSelect}
                className={`p-3 rounded-lg border-2 transition-all ${
                  isSelected
                    ? "bg-blue-100 border-blue-500 text-blue-900"
                    : canSelect
                    ? "bg-gray-50 border-gray-300 hover:bg-gray-100 text-gray-700"
                    : "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                }`}
              >
                <div className="font-medium">{player.name}</div>
                <div className="text-sm text-gray-900">ELO: {player.elo}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex justify-center">
          <button
            onClick={handleGenerateMatchup}
            disabled={selectedPlayers.length !== 4}
            className="bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            Generate Fair Matchup
          </button>
        </div>
      </div>

      {matchup && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Suggested Matchup
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Team 1 */}
            <div className="bg-blue-50 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-3">Team 1</h3>
              {matchup.team1.map((player) => (
                <div key={player.id} className="mb-2">
                  <div className="font-medium text-gray-900">{player.name}</div>
                  <div className="text-sm text-gray-900">ELO: {player.elo}</div>
                </div>
              ))}
              <div className="mt-3 pt-3 border-t border-blue-200">
                <div className="text-sm font-medium text-gray-700">
                  Avg ELO:{" "}
                  {Math.round(
                    matchup.team1.reduce((sum, p) => sum + p.elo, 0) / 2
                  )}
                </div>
              </div>
            </div>

            {/* VS */}
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-400">VS</div>
              <div className="text-sm text-gray-500 mt-2">
                ELO Difference: {Math.round(matchup.eloDifference)}
              </div>
            </div>

            {/* Team 2 */}
            <div className="bg-green-50 rounded-lg p-4">
              <h3 className="font-semibold text-green-900 mb-3">Team 2</h3>
              {matchup.team2.map((player) => (
                <div key={player.id} className="mb-2">
                  <div className="font-medium text-gray-900">{player.name}</div>
                  <div className="text-sm text-gray-900">ELO: {player.elo}</div>
                </div>
              ))}
              <div className="mt-3 pt-3 border-t border-green-200">
                <div className="text-sm font-medium text-gray-700">
                  Avg ELO:{" "}
                  {Math.round(
                    matchup.team2.reduce((sum, p) => sum + p.elo, 0) / 2
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-3 justify-center">
            <button
              onClick={() => {
                setMatchup(null);
                setSelectedPlayers([]);
              }}
              className="bg-gray-200 text-gray-700 py-2 px-6 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Start Over
            </button>
            <button
              onClick={handleCreateGame}
              disabled={submitting}
              className="bg-blue-600 text-white py-2 px-6 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {submitting ? "Creating..." : "Create Game with These Teams"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
