import { NextResponse } from "next/server";
import { getTeamWithRoster } from "@/lib/dynasty-data";

export async function GET(
  _request: Request,
  ctx: {
    params: Promise<{ teamId: string }>;
  },
) {
  const { teamId } = await ctx.params;
  const team = await getTeamWithRoster(teamId);

  if (!team) {
    return NextResponse.json({ message: "Team not found." }, { status: 404 });
  }

  const contractByPlayer = new Map(team.contracts.map((contract) => [contract.playerId, contract]));

  const roster = team.rosterEntries.map((entry) => ({
    id: entry.id,
    slot: entry.slot,
    player: entry.player,
    contract: contractByPlayer.get(entry.playerId) ?? null,
  }));

  return NextResponse.json(
    {
      team: {
        id: team.id,
        leagueId: team.leagueId,
        rosterId: team.rosterId,
        ownerId: team.ownerId,
        name: team.name,
        avatar: team.avatar,
        wins: team.wins,
        losses: team.losses,
        ties: team.ties,
        pointsFor: team.pointsFor,
        pointsAgainst: team.pointsAgainst,
      },
      roster,
    },
    { status: 200 },
  );
}
