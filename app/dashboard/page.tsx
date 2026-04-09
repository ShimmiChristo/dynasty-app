import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { SyncAdminPanel } from "@/components/SyncAdminPanel";
import { getCurrentUserFromSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import styles from "./page.module.css";

export default async function DashboardPage() {
  const user = await getCurrentUserFromSession();

  if (!user) {
    redirect("/signin");
  }

  const leagueId = process.env.SLEEPER_LEAGUE_ID?.trim() || "1180579971806679040";

  const [league, latestRun, teams, players, rosters, contracts] = await Promise.all([
    prisma.league.findUnique({ where: { id: leagueId } }),
    prisma.syncRun.findFirst({ where: { leagueId }, orderBy: { startedAt: "desc" } }),
    prisma.team.count({ where: { leagueId } }),
    prisma.player.count(),
    prisma.rosterEntry.count({ where: { leagueId } }),
    prisma.contract.count({ where: { leagueId } }),
  ]);

  const initialStatus = {
    leagueId,
    league: league
      ? {
          id: league.id,
          name: league.name,
          season: league.season,
          status: league.status,
          syncedAt: league.syncedAt ? league.syncedAt.toISOString() : null,
        }
      : null,
    latestRun: latestRun
      ? {
          id: latestRun.id,
          status: latestRun.status,
          startedAt: latestRun.startedAt.toISOString(),
          completedAt: latestRun.completedAt ? latestRun.completedAt.toISOString() : null,
          message: latestRun.message,
          teamsSynced: latestRun.teamsSynced,
          playersSynced: latestRun.playersSynced,
          rostersSynced: latestRun.rostersSynced,
          contractsSynced: latestRun.contractsSynced,
        }
      : null,
    tableCounts: {
      teams,
      players,
      rosters,
      contracts,
    },
  };

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <p className={styles.kicker}>Protected route</p>
        <h1 className={styles.title}>Dashboard</h1>

        <div className={styles.infoBlock}>
          <p>
            Signed in as <strong>{user.email}</strong>
          </p>
          <p>User ID: {user.id}</p>
          <p>Access check: /api/protected</p>
        </div>

        <SyncAdminPanel initialStatus={initialStatus} />

        <LogoutButton className={styles.logoutButton} />
      </section>
    </main>
  );
}