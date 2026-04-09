import { prisma } from "@/lib/prisma";

function getLeagueId(): string {
  return process.env.SLEEPER_LEAGUE_ID?.trim() || "1180579971806679040";
}

function buildTeamIdCandidates(input: string): string[] {
  const candidates = new Set<string>();
  const queue = [input.trim()];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || candidates.has(current)) {
      continue;
    }

    candidates.add(current);

    try {
      const decoded = decodeURIComponent(current);
      if (!candidates.has(decoded)) {
        queue.push(decoded);
      }
    } catch {
      // Ignore malformed encoding and keep current candidate.
    }
  }

  return [...candidates];
}

async function findTeamRecord(teamId: string) {
  const leagueId = getLeagueId();
  const candidates = buildTeamIdCandidates(teamId);
  const rosterIdCandidate = Number.parseInt(teamId, 10);
  const predicates: Array<{ id?: { in: string[] }; leagueId?: string; rosterId?: number }> = [
    { id: { in: candidates } },
  ];

  if (Number.isFinite(rosterIdCandidate)) {
    predicates.push({
      leagueId,
      rosterId: rosterIdCandidate,
    });
  }

  return prisma.team.findFirst({
    where: {
      OR: predicates,
    },
    select: { id: true },
  });
}

export async function getLeagueSnapshot() {
  const leagueId = getLeagueId();

  const league = await prisma.league.findUnique({
    where: { id: leagueId },
    include: {
      teams: {
        orderBy: [{ pointsFor: "desc" }, { wins: "desc" }, { rosterId: "asc" }],
      },
      syncRuns: {
        orderBy: { startedAt: "desc" },
        take: 1,
      },
    },
  });

  return league;
}

export async function getTeamWithRoster(teamId: string) {
  const teamRecord = await findTeamRecord(teamId);
  if (!teamRecord) {
    return null;
  }

  return prisma.team.findUnique({
    where: { id: teamRecord.id },
    include: {
      contracts: {
        include: {
          player: true,
        },
        orderBy: [{ season: "desc" }, { endYear: "desc" }],
      },
      rosterEntries: {
        include: {
          player: true,
        },
        orderBy: [{ slot: "asc" }, { player: { searchRank: "asc" } }, { player: { fullName: "asc" } }],
      },
      league: true,
    },
  });
}

export async function getPublicTeams() {
  const leagueId = getLeagueId();

  return prisma.team.findMany({
    where: { leagueId },
    orderBy: [{ pointsFor: "desc" }, { wins: "desc" }, { rosterId: "asc" }],
  });
}

export async function getAllTeamsWithRosters() {
  const leagueId = getLeagueId();

  return prisma.team.findMany({
    where: { leagueId },
    include: {
      contracts: {
        orderBy: [{ season: "desc" }, { endYear: "desc" }],
      },
      rosterEntries: {
        include: {
          player: true,
        },
        orderBy: [{ slot: "asc" }, { player: { searchRank: "asc" } }, { player: { fullName: "asc" } }],
      },
    },
    orderBy: [{ pointsFor: "desc" }, { wins: "desc" }, { rosterId: "asc" }],
  });
}
