import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateFairMatchup } from "@/lib/matchmaking";
import { verifyApiAuth } from "@/lib/auth";

/**
 * POST /api/matchmaking/fair-match
 * Generate a fair 4-player matchup
 *
 * Body: { playerIds: string[] } - Array of exactly 4 player IDs
 *
 * Returns: {
 *   team1: Player[],
 *   team2: Player[],
 *   eloDifference: number
 * }
 */
export async function POST(request: Request) {
  // Verify authentication (session or API key)
  const isAuthed = await verifyApiAuth(request);
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { playerIds } = await request.json();

    if (!playerIds || !Array.isArray(playerIds) || playerIds.length !== 4) {
      return NextResponse.json(
        { error: "Exactly 4 player IDs required" },
        { status: 400 }
      );
    }

    // Fetch players with their ELO ratings
    const players = await prisma.player.findMany({
      where: { id: { in: playerIds } },
      select: { id: true, name: true, elo: true },
    });

    if (players.length !== 4) {
      return NextResponse.json(
        { error: "All 4 players must exist" },
        { status: 404 }
      );
    }

    // Generate fair matchup
    const matchup = generateFairMatchup(players);

    return NextResponse.json(matchup);
  } catch (error) {
    console.error("Error generating fair matchup:", error);
    return NextResponse.json(
      { error: "Failed to generate fair matchup" },
      { status: 500 }
    );
  }
}
