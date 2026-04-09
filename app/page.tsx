import Link from "next/link";
import { getLeagueSnapshot } from "@/lib/dynasty-data";
import styles from "./page.module.css";

function formatRecord(wins: number | null, losses: number | null, ties: number | null): string {
  const w = wins ?? 0;
  const l = losses ?? 0;
  const t = ties ?? 0;
  return `${w}-${l}-${t}`;
}

function formatPoints(value: number | null): string {
  if (value === null) {
    return "-";
  }

  return value.toFixed(2);
}

export default async function Home() {
  const snapshot = await getLeagueSnapshot();

  if (!snapshot) {
    return (
      <main className={styles.page}>
        <section className={styles.heroCard}>
          <p className={styles.kicker}>Dynasty League Hub</p>
          <h1 className={styles.title}>Sync your league data to get started</h1>
          <p className={styles.description}>
            No league data has been synced yet. Sign in and trigger POST /api/sync?job=full, then refresh.
          </p>
          <div className={styles.actions}>
            <Link href="/signin" className={styles.primary}>
              Sign in
            </Link>
            <Link href="/signup" className={styles.secondary}>
              Create account
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <section className={styles.heroCard}>
        <p className={styles.kicker}>Sleeper + Contracts</p>
        <h1 className={styles.title}>{snapshot.name || "Dynasty Fantasy League"}</h1>
        <p className={styles.description}>
          Season {snapshot.season || "-"} • {snapshot.teams.length} teams • Last sync{" "}
          {snapshot.syncedAt ? new Date(snapshot.syncedAt).toLocaleString() : "pending"}
        </p>
      </section>

      <section className={styles.grid}>
        {snapshot.teams.map((team) => (
          <article key={team.id} className={styles.teamCard}>
            <div className={styles.teamHeader}>
              <div>
                <p className={styles.teamLabel}>Roster {team.rosterId}</p>
                <h2 className={styles.teamName}>{team.name}</h2>
              </div>
              <p className={styles.record}>{formatRecord(team.wins, team.losses, team.ties)}</p>
            </div>

            <dl className={styles.metrics}>
              <div>
                <dt>PF</dt>
                <dd>{formatPoints(team.pointsFor)}</dd>
              </div>
              <div>
                <dt>PA</dt>
                <dd>{formatPoints(team.pointsAgainst)}</dd>
              </div>
              <div>
                <dt>Players</dt>
                <dd>{team.playersCount}</dd>
              </div>
            </dl>

            <Link href={`/teams/${team.id}`} className={styles.viewLink}>
              View roster + contracts
            </Link>
          </article>
        ))}
      </section>
    </main>
  );
}
