import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateTeamTournament, generateSinglesTournament } from "@/lib/matchmaking";
import { verifyApiAuth } from "@/lib/auth";

/**
 * POST /api/matchmaking/tournament
 * Generate a tournament bracket
 *
 * Body: {
 *   playerIds: string[],
 *   mode: "teams" | "singles"
 * }
 *
 * Returns:
 * - For teams mode: { teams: TournamentTeam[], matches: TournamentMatch[], rounds: string[] }
 * - For singles mode: { rounds: Array<{ roundNumber: number, matches: Array<...> }> }
 */
export async function POST(request: Request) {
  // Verify authentication (session or API key)
  const isAuthed = await verifyApiAuth(request);
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { playerIds, mode } = await request.json();

    if (!playerIds || !Array.isArray(playerIds) || playerIds.length < 4) {
      return NextResponse.json(
        { error: "At least 4 player IDs required" },
        { status: 400 }
      );
    }

    if (!mode || (mode !== "teams" && mode !== "singles")) {
      return NextResponse.json(
        { error: "Mode must be 'teams' or 'singles'" },
        { status: 400 }
      );
    }

    // Fetch players with their ELO ratings
    const players = await prisma.player.findMany({
      where: { id: { in: playerIds } },
      select: { id: true, name: true, elo: true },
    });

    if (players.length !== playerIds.length) {
      return NextResponse.json(
        { error: "All players must exist" },
        { status: 404 }
      );
    }

    if (mode === "teams") {
      if (players.length % 2 !== 0) {
        return NextResponse.json(
          { error: "Team mode requires an even number of players" },
          { status: 400 }
        );
      }

      const tournament = generateTeamTournament(players);
      return NextResponse.json(tournament);
    } else {
      const tournament = generateSinglesTournament(players);
      return NextResponse.json(tournament);
    }
  } catch (error) {
    console.error("Error generating tournament:", error);
    return NextResponse.json(
      { error: "Failed to generate tournament" },
      { status: 500 }
    );
  }
}
