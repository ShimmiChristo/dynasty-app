import Link from "next/link";
import { notFound } from "next/navigation";
import { getTeamWithRoster } from "@/lib/dynasty-data";
import styles from "./page.module.css";

type TeamPageProps = {
  params: Promise<{
    teamId: string;
  }>;
};

function money(value: number | null): string {
  if (value === null) {
    return "-";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function yearsLabel(startYear: number | null, endYear: number | null): string {
  if (startYear && endYear) {
    return `${startYear}-${endYear}`;
  }

  if (endYear) {
    return `through ${endYear}`;
  }

  if (startYear) {
    return `from ${startYear}`;
  }

  return "-";
}

function slotLabel(slot: string): string {
  if (slot === "starter") {
    return "Starter";
  }

  if (slot === "taxi") {
    return "Taxi";
  }

  if (slot === "reserve") {
    return "Reserve";
  }

  return "Bench";
}

export default async function TeamPage({ params }: TeamPageProps) {
  const { teamId } = await params;
  const team = await getTeamWithRoster(teamId);

  if (!team) {
    notFound();
  }

  const activeContracts = new Map(team.contracts.map((contract) => [contract.playerId, contract]));

  return (
    <main className={styles.page}>
      <section className={styles.headerCard}>
        <Link href="/" className={styles.backLink}>
          Back to league
        </Link>
        <h1 className={styles.teamName}>{team.name}</h1>
        <p className={styles.subtitle}>
          Record {team.wins ?? 0}-{team.losses ?? 0}-{team.ties ?? 0} • Roster {team.rosterId}
        </p>
      </section>

      <section className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Player</th>
              <th>Pos</th>
              <th>NFL</th>
              <th>Slot</th>
              <th>Contract</th>
              <th>Years</th>
              <th>Salary</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {team.rosterEntries.map((entry) => {
              const contract = activeContracts.get(entry.playerId);
              const name = entry.player.fullName || `${entry.player.firstName || ""} ${entry.player.lastName || ""}`.trim();

              return (
                <tr key={entry.id}>
                  <td>{name || entry.player.id}</td>
                  <td>{entry.player.position || "-"}</td>
                  <td>{entry.player.team || "-"}</td>
                  <td>{slotLabel(entry.slot)}</td>
                  <td>{contract?.contractType || "-"}</td>
                  <td>{yearsLabel(contract?.startYear ?? null, contract?.endYear ?? null)}</td>
                  <td>{money(contract?.annualSalary ?? null)}</td>
                  <td>{contract?.status || "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </main>
  );
}
