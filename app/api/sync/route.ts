import { NextResponse } from "next/server";
import { getCurrentUserFromSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { runDynastySync, type SyncJobKind } from "@/lib/dynasty-sync";

function parseSyncJob(value: string | null | undefined): SyncJobKind | null {
  if (!value) {
    return null;
  }

  if (value === "full" || value === "sleeper" || value === "contracts") {
    return value;
  }

  return null;
}

function isAuthorizedBySharedSecret(request: Request): boolean {
  const secret = process.env.SYNC_SHARED_SECRET?.trim();
  if (!secret) {
    return false;
  }

  const provided = request.headers.get("x-sync-token")?.trim();
  return Boolean(provided && provided === secret);
}

export async function GET() {
  const leagueId = process.env.SLEEPER_LEAGUE_ID?.trim() || "1180579971806679040";

  const [league, latestRun, teams, players, rosters, contracts] = await Promise.all([
    prisma.league.findUnique({ where: { id: leagueId } }),
    prisma.syncRun.findFirst({
      where: { leagueId },
      orderBy: { startedAt: "desc" },
    }),
    prisma.team.count({ where: { leagueId } }),
    prisma.player.count(),
    prisma.rosterEntry.count({ where: { leagueId } }),
    prisma.contract.count({ where: { leagueId } }),
  ]);

  return NextResponse.json(
    {
      leagueId,
      league,
      latestRun,
      tableCounts: {
        teams,
        players,
        rosters,
        contracts,
      },
    },
    { status: 200 },
  );
}

export async function POST(request: Request) {
  const sessionUser = await getCurrentUserFromSession();
  const authorizedBySecret = isAuthorizedBySharedSecret(request);

  if (!sessionUser && !authorizedBySecret) {
    return NextResponse.json(
      { message: "Unauthorized. Sign in or provide x-sync-token." },
      { status: 401 },
    );
  }

  let bodyJob: SyncJobKind | null = null;
  try {
    const body = (await request.json()) as { job?: string };
    bodyJob = parseSyncJob(body?.job ?? null);
  } catch {
    bodyJob = null;
  }

  const url = new URL(request.url);
  const queryJob = parseSyncJob(url.searchParams.get("job"));
  const job = queryJob ?? bodyJob ?? "full";

  try {
    const summary = await runDynastySync(job);
    return NextResponse.json({ summary }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
