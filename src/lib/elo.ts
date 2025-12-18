/**
 * ELO Rating System for Foosball
 *
 * Features:
 * - Considers rating difference between teams
 * - Accounts for score margin (bigger wins = more points)
 * - Distributes points to all team members
 */

// Base K-factor (how much ratings can change per game)
const BASE_K_FACTOR = 32;

/**
 * Calculate expected score for a player/team
 * Returns a value between 0 and 1 representing win probability
 */
function calculateExpectedScore(playerRating: number, opponentRating: number): number {
  return 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
}

/**
 * Calculate score margin multiplier
 * Larger score differences result in bigger rating changes
 *
 * Examples:
 * 10-0: 1.5x multiplier
 * 10-5: 1.1x multiplier
 * 10-9: 1.0x multiplier
 */
function calculateScoreMarginMultiplier(winnerScore: number, loserScore: number): number {
  const margin = winnerScore - loserScore;
  // Linear scaling: +5% per goal difference (capped at 1.5x for 10-0)
  return Math.min(1 + (margin * 0.05), 1.5);
}

/**
 * Calculate ELO change for a player
 *
 * @param playerRating Current player ELO
 * @param opponentRating Opponent/opposing team average ELO
 * @param actualScore 1 for win, 0 for loss
 * @param scoreMarginMultiplier Multiplier based on score difference
 * @returns ELO change (positive for gain, negative for loss)
 */
function calculateEloChange(
  playerRating: number,
  opponentRating: number,
  actualScore: number, // 1 = win, 0 = loss
  scoreMarginMultiplier: number
): number {
  const expectedScore = calculateExpectedScore(playerRating, opponentRating);
  const kFactor = BASE_K_FACTOR * scoreMarginMultiplier;
  return Math.round(kFactor * (actualScore - expectedScore));
}

/**
 * Calculate ELO changes for all players in a game
 *
 * @param team1Players Array of {playerId, currentElo}
 * @param team2Players Array of {playerId, currentElo}
 * @param team1Score Final score for team 1
 * @param team2Score Final score for team 2
 * @returns Map of playerId to ELO change
 */
export function calculateGameEloChanges(
  team1Players: Array<{ playerId: string; currentElo: number }>,
  team2Players: Array<{ playerId: string; currentElo: number }>,
  team1Score: number,
  team2Score: number
): Map<string, number> {
  const changes = new Map<string, number>();

  // Calculate average ELO for each team
  const team1AvgElo =
    team1Players.reduce((sum, p) => sum + p.currentElo, 0) / team1Players.length;
  const team2AvgElo =
    team2Players.reduce((sum, p) => sum + p.currentElo, 0) / team2Players.length;

  // Determine winner and calculate score margin multiplier
  const team1Won = team1Score > team2Score;
  const winnerScore = team1Won ? team1Score : team2Score;
  const loserScore = team1Won ? team2Score : team1Score;
  const scoreMarginMultiplier = calculateScoreMarginMultiplier(winnerScore, loserScore);

  // Calculate ELO changes for team 1 players
  team1Players.forEach((player) => {
    const actualScore = team1Won ? 1 : 0;
    const eloChange = calculateEloChange(
      player.currentElo,
      team2AvgElo,
      actualScore,
      scoreMarginMultiplier
    );
    changes.set(player.playerId, eloChange);
  });

  // Calculate ELO changes for team 2 players
  team2Players.forEach((player) => {
    const actualScore = team1Won ? 0 : 1;
    const eloChange = calculateEloChange(
      player.currentElo,
      team1AvgElo,
      actualScore,
      scoreMarginMultiplier
    );
    changes.set(player.playerId, eloChange);
  });

  return changes;
}

/**
 * Format ELO change for display
 * @param change ELO change value
 * @returns Formatted string like "+15" or "-8"
 */
export function formatEloChange(change: number): string {
  return change > 0 ? `+${change}` : `${change}`;
}
