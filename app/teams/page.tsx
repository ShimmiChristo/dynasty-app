import { getAllTeamsWithRosters } from "@/lib/dynasty-data";
import { TeamsRosterBrowser } from "./TeamsRosterBrowser";
import styles from "./page.module.css";

export default async function TeamsPage() {
  const teamsRaw = await getAllTeamsWithRosters();
  const teams = teamsRaw.map((team) => ({
    id: team.id,
    name: team.name,
    rosterId: team.rosterId,
    contracts: team.contracts.map((contract) => ({
      playerId: contract.playerId,
      season: contract.season,
      contractType: contract.contractType,
      endYear: contract.endYear,
      annualSalary: contract.annualSalary,
      status: contract.status,
    })),
    rosterEntries: team.rosterEntries.map((entry) => ({
      id: entry.id,
      slot: entry.slot,
      playerId: entry.playerId,
      player: {
        id: entry.player.id,
        fullName: entry.player.fullName,
        firstName: entry.player.firstName,
        lastName: entry.player.lastName,
        position: entry.player.position,
        team: entry.player.team,
      },
    })),
  }));

  if (teams.length === 0) {
    return (
      <main className={styles.page}>
        <section className={styles.emptyCard}>
          <h1>All Teams and Rosters</h1>
          <p>No teams are synced yet. Run POST /api/sync?job=full and refresh.</p>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <section className={styles.headerCard}>
        <h1>All Teams and Rosters</h1>
        <p>{teams.length} teams in one view. Open any team for full details.</p>
      </section>

      <TeamsRosterBrowser teams={teams} />
    </main>
  );
}
