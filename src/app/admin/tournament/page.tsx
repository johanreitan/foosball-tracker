"use client";

import { useEffect, useState } from "react";
import {
  generateTeamTournament,
  generateSinglesTournament,
  type Player,
  type TournamentMatch,
  type TournamentTeam,
} from "@/lib/matchmaking";

type Mode = "teams" | "singles";

interface MatchResult {
  matchId: string;
  team1Score: number;
  team2Score: number;
}

export default function TournamentPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>("teams");
  const [tournament, setTournament] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Match registration modal state
  const [selectedMatch, setSelectedMatch] = useState<TournamentMatch | null>(null);
  const [team1Score, setTeam1Score] = useState("0");
  const [team2Score, setTeam2Score] = useState("0");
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
    } else {
      setSelectedPlayers([...selectedPlayers, playerId]);
    }
    setTournament(null);
    setError("");
  };

  const handleGenerateTournament = () => {
    setError("");

    const selected = players.filter((p) => selectedPlayers.includes(p.id));

    if (mode === "teams") {
      if (selected.length < 4 || selected.length % 2 !== 0) {
        setError("Team mode requires an even number of players (4, 6, 8, etc.)");
        return;
      }
      const tourney = generateTeamTournament(selected);
      setTournament(tourney);
    } else {
      if (selected.length < 4) {
        setError("Singles mode requires at least 4 players");
        return;
      }
      const tourney = generateSinglesTournament(selected);
      setTournament(tourney);
    }
  };

  const handleMatchClick = (match: TournamentMatch) => {
    // Only allow clicking on matches with both teams assigned and not yet completed
    if (match.team1Index === null || match.team2Index === null || match.winner !== null) {
      return;
    }
    setSelectedMatch(match);
    setTeam1Score("0");
    setTeam2Score("0");
  };

  const handleRegisterResult = async () => {
    if (!selectedMatch || !tournament) return;

    const score1 = parseInt(team1Score, 10);
    const score2 = parseInt(team2Score, 10);

    if (score1 === score2) {
      setError("Scores cannot be tied in foosball!");
      return;
    }

    if (score1 > 10 || score2 > 10 || score1 < 0 || score2 < 0) {
      setError("Scores must be between 0 and 10");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const team1 = tournament.teams[selectedMatch.team1Index!];
      const team2 = tournament.teams[selectedMatch.team2Index!];

      // Register the game
      const response = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          team1Players: team1.players.map((p: Player) => p.id),
          team2Players: team2.players.map((p: Player) => p.id),
          team1Score: score1,
          team2Score: score2,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to register game");
      }

      // Determine winner
      const winnerIndex = score1 > score2 ? selectedMatch.team1Index : selectedMatch.team2Index;

      // Step 1: Update the completed match with winner
      let updatedMatches = tournament.matches.map((m: TournamentMatch) => {
        if (m.id === selectedMatch.id) {
          return { ...m, winner: winnerIndex };
        }
        return m;
      });

      // Step 2: Update next round matches with winners
      updatedMatches = updatedMatches.map((m: TournamentMatch) => {
        // Find all matches that feed into this match
        const feeders = updatedMatches.filter(
          (fm: TournamentMatch) => fm.nextMatchId === m.id
        );

        // If both feeder matches have winners, update this match's teams
        if (feeders.length === 2 && feeders[0].winner !== null && feeders[1].winner !== null) {
          return {
            ...m,
            team1Index: feeders[0].winner,
            team2Index: feeders[1].winner,
          };
        }

        return m;
      });

      setTournament({ ...tournament, matches: updatedMatches });
      setSelectedMatch(null);
      setTeam1Score("0");
      setTeam2Score("0");
    } catch (err) {
      setError("Failed to register match result. Please try again.");
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const getTeamName = (teamIndex: number | null, teams: TournamentTeam[]): string => {
    if (teamIndex === null) return "TBD";
    return teams[teamIndex]?.name || "Unknown";
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-500">Loading players...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Tournament</h1>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Tournament Mode
        </h2>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => {
              setMode("teams");
              setTournament(null);
              setError("");
            }}
            className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all ${
              mode === "teams"
                ? "bg-blue-100 border-blue-500 text-blue-900 font-semibold"
                : "bg-gray-50 border-gray-300 hover:bg-gray-100 text-gray-700"
            }`}
          >
            <div className="font-medium">Teams Mode</div>
            <div className="text-sm mt-1">
              Elimination bracket with fixed teams
            </div>
          </button>
          <button
            onClick={() => {
              setMode("singles");
              setTournament(null);
              setError("");
            }}
            className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all ${
              mode === "singles"
                ? "bg-green-100 border-green-500 text-green-900 font-semibold"
                : "bg-gray-50 border-gray-300 hover:bg-gray-100 text-gray-700"
            }`}
          >
            <div className="font-medium">Singles Mode</div>
            <div className="text-sm mt-1">
              Round-robin with rotating partners
            </div>
          </button>
        </div>

        <h3 className="font-medium text-gray-800 mb-3">Select Players</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          {players.map((player) => {
            const isSelected = selectedPlayers.includes(player.id);
            return (
              <button
                key={player.id}
                onClick={() => handlePlayerToggle(player.id)}
                className={`p-3 rounded-lg border-2 transition-all ${
                  isSelected
                    ? "bg-blue-100 border-blue-500 text-blue-900"
                    : "bg-gray-50 border-gray-300 hover:bg-gray-100 text-gray-700"
                }`}
              >
                <div className="font-medium">{player.name}</div>
                <div className="text-sm text-gray-900">ELO: {player.elo}</div>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm mb-4">
            {error}
          </div>
        )}

        <div className="text-sm text-gray-900 mb-4">
          Selected: {selectedPlayers.length} players
          {mode === "teams" && selectedPlayers.length % 2 !== 0 && (
            <span className="text-orange-600 ml-2">(Need even number)</span>
          )}
        </div>

        <button
          onClick={handleGenerateTournament}
          disabled={selectedPlayers.length < 4}
          className="bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
        >
          Generate Tournament
        </button>
      </div>

      {tournament && mode === "teams" && (
        <div className="space-y-6">
          {/* Teams Overview */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Teams</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {tournament.teams.map((team: TournamentTeam, index: number) => (
                <div key={index} className="bg-gray-50 rounded-lg p-3">
                  <div className="font-semibold text-gray-800 mb-2">
                    {team.name}
                  </div>
                  {team.players.map((player: Player) => (
                    <div key={player.id} className="text-sm text-gray-700">
                      {player.name} ({player.elo})
                    </div>
                  ))}
                  <div className="text-xs text-gray-500 mt-2">
                    Avg ELO: {team.avgElo}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bracket */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Tournament Bracket
            </h2>

            {tournament.rounds.map((roundName: string) => {
              const roundMatches = tournament.matches.filter(
                (m: TournamentMatch) => m.round === roundName
              );

              return (
                <div key={roundName} className="mb-6 last:mb-0">
                  <h3 className="font-medium text-gray-700 mb-3 text-lg">
                    {roundName}
                  </h3>
                  <div className="space-y-3">
                    {roundMatches.map((match: TournamentMatch) => {
                      const team1 =
                        match.team1Index !== null
                          ? tournament.teams[match.team1Index]
                          : null;
                      const team2 =
                        match.team2Index !== null
                          ? tournament.teams[match.team2Index]
                          : null;

                      const isCompleted = match.winner !== null;
                      const isBye = match.team2Index === null;
                      const isClickable = team1 && team2 && !isCompleted;

                      return (
                        <button
                          key={match.id}
                          onClick={() => isClickable && handleMatchClick(match)}
                          disabled={!isClickable}
                          className={`w-full rounded-lg p-4 border-2 transition-all text-left ${
                            isCompleted
                              ? "bg-gray-50 border-gray-300"
                              : isBye
                              ? "bg-yellow-50 border-yellow-300"
                              : isClickable
                              ? "bg-blue-50 border-blue-300 hover:bg-blue-100 cursor-pointer"
                              : "bg-gray-100 border-gray-200"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div
                                className={`font-medium ${
                                  match.winner === match.team1Index
                                    ? "text-green-700"
                                    : "text-gray-900"
                                }`}
                              >
                                {team1 ? team1.name : "TBD"}
                                {team1 && (
                                  <span className="text-sm text-gray-900 ml-2">
                                    (ELO: {team1.avgElo})
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mx-4">
                              {isBye ? (
                                <span className="text-yellow-600 font-bold text-sm">
                                  BYE
                                </span>
                              ) : (
                                <span className="text-gray-400 font-bold">VS</span>
                              )}
                            </div>

                            <div className="flex-1 text-right">
                              <div
                                className={`font-medium ${
                                  match.winner === match.team2Index
                                    ? "text-green-700"
                                    : "text-gray-900"
                                }`}
                              >
                                {team2 ? team2.name : "TBD"}
                                {team2 && (
                                  <span className="text-sm text-gray-900 mr-2">
                                    (ELO: {team2.avgElo})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {isCompleted && match.winner !== null && (
                            <div className="mt-2 text-sm text-green-700 text-center font-semibold">
                              ✓ Winner: {getTeamName(match.winner, tournament.teams)}
                            </div>
                          )}

                          {isClickable && (
                            <div className="mt-2 text-xs text-blue-600 text-center">
                              Click to register result
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="mt-6 text-sm text-gray-900 bg-gray-50 p-4 rounded-lg">
              <strong>How to play:</strong> Click on any match to register the result.
              Winners automatically advance to the next round!
            </div>
          </div>
        </div>
      )}

      {/* Match Registration Modal */}
      {selectedMatch && tournament && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Register Match Result
            </h3>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm mb-4">
                {error}
              </div>
            )}

            <div className="space-y-4 mb-6">
              {/* Team 1 */}
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="font-semibold text-blue-900 mb-2">
                  {tournament.teams[selectedMatch.team1Index!].name}
                </div>
                <div className="text-sm text-gray-700 mb-3">
                  {tournament.teams[selectedMatch.team1Index!].players
                    .map((p: Player) => p.name)
                    .join(", ")}
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-gray-700">
                    Score:
                  </label>
                  <select
                    value={team1Score}
                    onChange={(e) => setTeam1Score(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Team 2 */}
              <div className="bg-green-50 rounded-lg p-4">
                <div className="font-semibold text-green-900 mb-2">
                  {tournament.teams[selectedMatch.team2Index!].name}
                </div>
                <div className="text-sm text-gray-700 mb-3">
                  {tournament.teams[selectedMatch.team2Index!].players
                    .map((p: Player) => p.name)
                    .join(", ")}
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-gray-700">
                    Score:
                  </label>
                  <select
                    value={team2Score}
                    onChange={(e) => setTeam2Score(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setSelectedMatch(null);
                  setError("");
                }}
                disabled={submitting}
                className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-300 disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRegisterResult}
                disabled={submitting || team1Score === team2Score}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? "Saving..." : "Save Result"}
              </button>
            </div>
          </div>
        </div>
      )}

      {tournament && mode === "singles" && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Singles Tournament - Round Robin
          </h2>

          <div className="space-y-6">
            {tournament.rounds.map(
              (round: {
                roundNumber: number;
                matches: Array<{ team1: Player[]; team2: Player[] }>;
              }) => (
                <div key={round.roundNumber}>
                  <h3 className="font-medium text-gray-700 mb-3">
                    Round {round.roundNumber}
                  </h3>
                  <div className="space-y-3">
                    {round.matches.map(
                      (
                        match: { team1: Player[]; team2: Player[] },
                        matchIndex: number
                      ) => (
                        <div
                          key={matchIndex}
                          className="bg-gray-50 rounded-lg p-4 border-2 border-gray-300"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium text-gray-900">
                                {match.team1.map((p) => p.name).join(" + ")}
                              </div>
                              <div className="text-sm text-gray-900">
                                Combined ELO:{" "}
                                {match.team1.reduce((sum, p) => sum + p.elo, 0)}
                              </div>
                            </div>
                            <div className="text-gray-400 font-bold mx-4">
                              VS
                            </div>
                            <div className="text-right">
                              <div className="font-medium text-gray-900">
                                {match.team2.map((p) => p.name).join(" + ")}
                              </div>
                              <div className="text-sm text-gray-900">
                                Combined ELO:{" "}
                                {match.team2.reduce((sum, p) => sum + p.elo, 0)}
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )
            )}
          </div>

          <div className="mt-6 text-sm text-gray-900 bg-gray-50 p-4 rounded-lg">
            <strong>How it works:</strong> Register each game manually via the Games
            page. Track individual wins to determine the overall champion.
          </div>
        </div>
      )}
    </div>
  );
}
