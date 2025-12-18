/**
 * Matchmaking utilities for creating fair teams and tournaments
 */

export interface Player {
  id: string;
  name: string;
  elo: number;
}

export interface TeamMatchup {
  team1: Player[];
  team2: Player[];
  eloDifference: number;
}

/**
 * Generate the fairest possible team matchup from 4 players
 * Strategy: Try different combinations and pick the one with smallest ELO difference
 */
export function generateFairMatchup(players: Player[]): TeamMatchup {
  if (players.length !== 4) {
    throw new Error("Fair matchup requires exactly 4 players");
  }

  // Sort players by ELO (highest to lowest)
  const sorted = [...players].sort((a, b) => b.elo - a.elo);

  // Try different team combinations and find the fairest
  const combinations: TeamMatchup[] = [
    // Strategy 1: Highest + Lowest vs Middle two
    {
      team1: [sorted[0], sorted[3]],
      team2: [sorted[1], sorted[2]],
      eloDifference: 0,
    },
    // Strategy 2: Top two vs Bottom two
    {
      team1: [sorted[0], sorted[1]],
      team2: [sorted[2], sorted[3]],
      eloDifference: 0,
    },
    // Strategy 3: 1st + 3rd vs 2nd + 4th
    {
      team1: [sorted[0], sorted[2]],
      team2: [sorted[1], sorted[3]],
      eloDifference: 0,
    },
  ];

  // Calculate ELO differences for each combination
  combinations.forEach((combo) => {
    const team1Avg = combo.team1.reduce((sum, p) => sum + p.elo, 0) / 2;
    const team2Avg = combo.team2.reduce((sum, p) => sum + p.elo, 0) / 2;
    combo.eloDifference = Math.abs(team1Avg - team2Avg);
  });

  // Return the combination with smallest ELO difference
  return combinations.sort((a, b) => a.eloDifference - b.eloDifference)[0];
}

export interface TournamentMatch {
  id: string;
  round: string; // "1/8", "1/4", "Semi", "Final"
  team1Index: number | null;
  team2Index: number | null;
  winner: number | null; // team index that won
  nextMatchId: string | null; // ID of match winner advances to
}

export interface TournamentTeam {
  name: string;
  players: Player[];
  avgElo: number;
}

/**
 * Generate a proper elimination tournament bracket
 * Supports 4, 6, 8, 12, 16 teams with byes when needed
 */
export function generateTeamTournament(players: Player[]): {
  teams: TournamentTeam[];
  matches: TournamentMatch[];
  rounds: string[];
} {
  if (players.length < 4 || players.length % 2 !== 0) {
    throw new Error("Team tournament requires an even number of players (4+)");
  }

  // Sort by ELO and create balanced teams
  const sorted = [...players].sort((a, b) => b.elo - a.elo);
  const teamCount = players.length / 2;
  const teams: TournamentTeam[] = [];

  for (let i = 0; i < teamCount; i++) {
    const teamPlayers = [sorted[i], sorted[players.length - 1 - i]];
    teams.push({
      name: `Team ${i + 1}`,
      players: teamPlayers,
      avgElo: Math.round(
        teamPlayers.reduce((sum, p) => sum + p.elo, 0) / teamPlayers.length
      ),
    });
  }

  // Determine bracket structure
  const rounds: string[] = [];
  const matches: TournamentMatch[] = [];

  let nextPowerOf2 = 2;
  while (nextPowerOf2 < teamCount) {
    nextPowerOf2 *= 2;
  }

  // Determine round names based on bracket size
  if (nextPowerOf2 >= 16) rounds.push("1/8-Finals");
  if (nextPowerOf2 >= 8) rounds.push("Quarter-Finals");
  if (nextPowerOf2 >= 4) rounds.push("Semi-Finals");
  rounds.push("Final");

  // Build bracket from bottom up
  let currentRoundMatches: string[] = [];
  let matchCounter = 0;

  // First round
  const firstRoundSize = teamCount;
  const byes = nextPowerOf2 - teamCount;

  for (let i = 0; i < Math.ceil(firstRoundSize / 2); i++) {
    const matchId = `match-${matchCounter++}`;
    const team1 = i * 2;
    const team2 = i * 2 + 1 < teamCount ? i * 2 + 1 : null;

    matches.push({
      id: matchId,
      round: rounds[0],
      team1Index: team1,
      team2Index: team2,
      winner: team2 === null ? team1 : null, // Auto-win if bye
      nextMatchId: null, // Will be set later
    });

    currentRoundMatches.push(matchId);
  }

  // Build subsequent rounds
  for (let roundIndex = 1; roundIndex < rounds.length; roundIndex++) {
    const nextRoundMatches: string[] = [];
    const matchesInRound = currentRoundMatches.length / 2;

    for (let i = 0; i < matchesInRound; i++) {
      const matchId = `match-${matchCounter++}`;

      matches.push({
        id: matchId,
        round: rounds[roundIndex],
        team1Index: null, // TBD from previous round
        team2Index: null, // TBD from previous round
        winner: null,
        nextMatchId: null,
      });

      // Link previous round matches to this one
      const prevMatch1 = matches.find((m) => m.id === currentRoundMatches[i * 2]);
      const prevMatch2 = matches.find((m) => m.id === currentRoundMatches[i * 2 + 1]);

      if (prevMatch1) prevMatch1.nextMatchId = matchId;
      if (prevMatch2) prevMatch2.nextMatchId = matchId;

      nextRoundMatches.push(matchId);
    }

    currentRoundMatches = nextRoundMatches;
  }

  return { teams, matches, rounds };
}

/**
 * Generate a round-robin singles tournament
 * Each player plays with different partners against different opponents
 */
export function generateSinglesTournament(players: Player[]): {
  rounds: Array<{
    roundNumber: number;
    matches: Array<{
      team1: Player[];
      team2: Player[];
    }>;
  }>;
} {
  if (players.length < 4) {
    throw new Error("Singles tournament requires at least 4 players");
  }

  // For singles mode, we'll create a round-robin where each player
  // partners with different players across multiple games
  // This is complex, so let's start with a simple version for 4 players

  if (players.length === 4) {
    // With 4 players (A, B, C, D), create 3 different matchups:
    // Round 1: A+B vs C+D
    // Round 2: A+C vs B+D
    // Round 3: A+D vs B+C
    const [p1, p2, p3, p4] = players;

    return {
      rounds: [
        {
          roundNumber: 1,
          matches: [
            {
              team1: [p1, p2],
              team2: [p3, p4],
            },
          ],
        },
        {
          roundNumber: 2,
          matches: [
            {
              team1: [p1, p3],
              team2: [p2, p4],
            },
          ],
        },
        {
          roundNumber: 3,
          matches: [
            {
              team1: [p1, p4],
              team2: [p2, p3],
            },
          ],
        },
      ],
    };
  }

  // For more than 4 players, create balanced pairings
  // This is a simplified version - more complex algorithms exist
  const rounds: Array<{
    roundNumber: number;
    matches: Array<{ team1: Player[]; team2: Player[] }>;
  }> = [];

  // Create at least 3 rounds with different pairings
  const numRounds = Math.min(3, Math.floor(players.length / 2));

  for (let round = 0; round < numRounds; round++) {
    const shuffled = [...players].sort(() => Math.random() - 0.5);
    const matches: Array<{ team1: Player[]; team2: Player[] }> = [];

    for (let i = 0; i < shuffled.length; i += 4) {
      if (i + 3 < shuffled.length) {
        matches.push({
          team1: [shuffled[i], shuffled[i + 1]],
          team2: [shuffled[i + 2], shuffled[i + 3]],
        });
      }
    }

    rounds.push({
      roundNumber: round + 1,
      matches,
    });
  }

  return { rounds };
}
