import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const game = await prisma.game.findUnique({
      where: { id },
      include: {
        players: {
          include: {
            player: true,
          },
        },
      },
    });

    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    return NextResponse.json(game);
  } catch (error) {
    console.error("Error fetching game:", error);
    return NextResponse.json(
      { error: "Failed to fetch game" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    // Delete existing game players and recreate
    await prisma.gamePlayer.deleteMany({
      where: { gameId: id },
    });

    const game = await prisma.game.update({
      where: { id },
      data: {
        playedAt: playedAt ? new Date(playedAt) : undefined,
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

    return NextResponse.json(game);
  } catch (error) {
    console.error("Error updating game:", error);
    if ((error as { code?: string }).code === "P2025") {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to update game" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.game.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting game:", error);
    if ((error as { code?: string }).code === "P2025") {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to delete game" },
      { status: 500 }
    );
  }
}
