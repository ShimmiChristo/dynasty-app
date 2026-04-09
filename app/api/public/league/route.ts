import { NextResponse } from "next/server";
import { getLeagueSnapshot } from "@/lib/dynasty-data";

export async function GET() {
  const league = await getLeagueSnapshot();

  if (!league) {
    return NextResponse.json(
      {
        message: "League not synced yet.",
      },
      { status: 404 },
    );
  }

  return NextResponse.json(
    {
      league: {
        id: league.id,
        name: league.name,
        season: league.season,
        status: league.status,
        sport: league.sport,
        syncedAt: league.syncedAt,
      },
      teams: league.teams,
      latestSyncRun: league.syncRuns[0] ?? null,
    },
    { status: 200 },
  );
}
