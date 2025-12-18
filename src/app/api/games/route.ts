import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { calculateGameEloChanges } from "@/lib/elo";
import { verifyApiAuth } from "@/lib/auth";

export async function GET(request: Request) {
  // Verify authentication (session or API key)
  const isAuthed = await verifyApiAuth(request);
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const games = await prisma.game.findMany({
      orderBy: { playedAt: "desc" },
      include: {
        players: {
          include: {
            player: true,
          },
        },
      },
    });
    return NextResponse.json(games);
  } catch (error) {
    console.error("Error fetching games:", error);
    return NextResponse.json(
      { error: "Failed to fetch games" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  // Verify authentication (session or API key)
  const isAuthed = await verifyApiAuth(request);
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { playedAt, team1Score, team2Score, team1Players, team2Players } =
      await request.json();

    if (team1Score === undefined || team2Score === undefined) {
      return NextResponse.json(
        { error: "Scores are required" },
        { status: 400 }
      );
    }

    if (
      !team1Players ||
      !team2Players ||
      team1Players.length === 0 ||
      team2Players.length === 0
    ) {
      return NextResponse.json(
        { error: "Both teams must have at least one player" },
        { status: 400 }
      );
    }

    // Fetch current ELO ratings for all players
    const allPlayerIds = [...team1Players, ...team2Players];
    const players = await prisma.player.findMany({
      where: { id: { in: allPlayerIds } },
      select: { id: true, elo: true },
    });

    const playerEloMap = new Map(players.map((p) => [p.id, p.elo]));

    // Prepare player data for ELO calculation
    const team1Data = team1Players.map((id: string) => ({
      playerId: id,
      currentElo: playerEloMap.get(id) || 1000,
    }));
    const team2Data = team2Players.map((id: string) => ({
      playerId: id,
      currentElo: playerEloMap.get(id) || 1000,
    }));

    // Calculate ELO changes
    const eloChanges = calculateGameEloChanges(
      team1Data,
      team2Data,
      parseInt(team1Score, 10),
      parseInt(team2Score, 10)
    );

    // Create game and update player ELOs in a transaction
    const game = await prisma.$transaction(async (tx) => {
      // Create the game
      const newGame = await tx.game.create({
        data: {
          playedAt: playedAt ? new Date(playedAt) : new Date(),
          team1Score: parseInt(team1Score, 10),
          team2Score: parseInt(team2Score, 10),
          players: {
            create: [
              ...team1Players.map((playerId: string) => ({
                playerId,
                team: 1,
              })),
              ...team2Players.map((playerId: string) => ({
                playerId,
                team: 2,
              })),
            ],
          },
        },
        include: {
          players: {
            include: {
              player: true,
            },
          },
        },
      });

      // Update player ELOs
      for (const [playerId, eloChange] of eloChanges.entries()) {
        const currentElo = playerEloMap.get(playerId) || 1000;
        await tx.player.update({
          where: { id: playerId },
          data: { elo: currentElo + eloChange },
        });
      }

      return newGame;
    });

    return NextResponse.json(game, { status: 201 });
  } catch (error) {
    console.error("Error creating game:", error);
    return NextResponse.json(
      { error: "Failed to create game" },
      { status: 500 }
    );
  }
}
