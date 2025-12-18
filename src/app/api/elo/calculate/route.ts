import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { calculateGameEloChanges } from "@/lib/elo";
import { verifyApiAuth } from "@/lib/auth";

/**
 * POST /api/elo/calculate
 * Calculate ELO changes for a hypothetical game (without saving)
 *
 * Body: {
 *   team1PlayerIds: string[],
 *   team2PlayerIds: string[],
 *   team1Score: number,
 *   team2Score: number
 * }
 *
 * Returns: {
 *   changes: { playerId: string, name: string, currentElo: number, change: number, newElo: number }[]
 * }
 */
export async function POST(request: Request) {
  // Verify authentication (session or API key)
  const isAuthed = await verifyApiAuth(request);
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { team1PlayerIds, team2PlayerIds, team1Score, team2Score } =
      await request.json();

    if (!team1PlayerIds || !team2PlayerIds || !Array.isArray(team1PlayerIds) || !Array.isArray(team2PlayerIds)) {
      return NextResponse.json(
        { error: "team1PlayerIds and team2PlayerIds must be arrays" },
        { status: 400 }
      );
    }

    if (team1Score === undefined || team2Score === undefined) {
      return NextResponse.json(
        { error: "team1Score and team2Score are required" },
        { status: 400 }
      );
    }

    if (team1PlayerIds.length === 0 || team2PlayerIds.length === 0) {
      return NextResponse.json(
        { error: "Both teams must have at least one player" },
        { status: 400 }
      );
    }

    // Fetch all players
    const allPlayerIds = [...team1PlayerIds, ...team2PlayerIds];
    const players = await prisma.player.findMany({
      where: { id: { in: allPlayerIds } },
      select: { id: true, name: true, elo: true },
    });

    if (players.length !== allPlayerIds.length) {
      return NextResponse.json(
        { error: "All players must exist" },
        { status: 404 }
      );
    }

    const playerMap = new Map(players.map((p) => [p.id, p]));

    // Prepare data for ELO calculation
    const team1Data = team1PlayerIds.map((id) => ({
      playerId: id,
      currentElo: playerMap.get(id)!.elo,
    }));

    const team2Data = team2PlayerIds.map((id) => ({
      playerId: id,
      currentElo: playerMap.get(id)!.elo,
    }));

    // Calculate ELO changes
    const eloChanges = calculateGameEloChanges(
      team1Data,
      team2Data,
      parseInt(team1Score.toString(), 10),
      parseInt(team2Score.toString(), 10)
    );

    // Format response
    const changes = Array.from(eloChanges.entries()).map(([playerId, change]) => {
      const player = playerMap.get(playerId)!;
      return {
        playerId,
        name: player.name,
        currentElo: player.elo,
        change,
        newElo: player.elo + change,
      };
    });

    return NextResponse.json({ changes });
  } catch (error) {
    console.error("Error calculating ELO:", error);
    return NextResponse.json(
      { error: "Failed to calculate ELO changes" },
      { status: 500 }
    );
  }
}
