"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import styles from "./page.module.css";

type TeamData = {
  id: string;
  name: string;
  rosterId: number;
  contracts: Array<{
    playerId: string;
    season: number;
    contractType: string | null;
    endYear: number | null;
    annualSalary: number | null;
    status: string | null;
  }>;
  rosterEntries: Array<{
    id: string;
    slot: string;
    playerId: string;
    player: {
      id: string;
      fullName: string | null;
      firstName: string | null;
      lastName: string | null;
      position: string | null;
      team: string | null;
    };
  }>;
};

type TeamsRosterBrowserProps = {
  teams: TeamData[];
};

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

function chooseLatestContract(
  contracts: Array<{
    playerId: string;
    season: number;
    contractType: string | null;
    endYear: number | null;
    annualSalary: number | null;
    status: string | null;
  }>,
) {
  const byPlayer = new Map<string, (typeof contracts)[number]>();

  for (const contract of contracts) {
    const existing = byPlayer.get(contract.playerId);
    if (!existing) {
      byPlayer.set(contract.playerId, contract);
      continue;
    }

    if (contract.season > existing.season) {
      byPlayer.set(contract.playerId, contract);
      continue;
    }

    const existingEnd = existing.endYear ?? -1;
    const incomingEnd = contract.endYear ?? -1;
    if (contract.season === existing.season && incomingEnd > existingEnd) {
      byPlayer.set(contract.playerId, contract);
    }
  }

  return byPlayer;
}

function playerName(entry: TeamData["rosterEntries"][number]): string {
  return (
    entry.player.fullName ||
    `${entry.player.firstName || ""} ${entry.player.lastName || ""}`.trim() ||
    entry.player.id
  );
}

export function TeamsRosterBrowser({ teams }: TeamsRosterBrowserProps) {
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState("all");
  const [slot, setSlot] = useState("all");

  const positionOptions = useMemo(() => {
    const set = new Set<string>();
    for (const team of teams) {
      for (const entry of team.rosterEntries) {
        if (entry.player.position) {
          set.add(entry.player.position);
        }
      }
    }

    return [...set].sort((a, b) => a.localeCompare(b));
  }, [teams]);

  const filteredTeams = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return teams
      .map((team) => {
        const matchingEntries = team.rosterEntries.filter((entry) => {
          const name = playerName(entry).toLowerCase();
          const teamNameMatch = team.name.toLowerCase().includes(normalizedSearch);
          const playerMatch = name.includes(normalizedSearch);
          const searchMatch = normalizedSearch.length === 0 || teamNameMatch || playerMatch;
          const positionMatch = position === "all" || entry.player.position === position;
          const slotMatch = slot === "all" || entry.slot === slot;

          return searchMatch && positionMatch && slotMatch;
        });

        return {
          ...team,
          rosterEntries: matchingEntries,
        };
      })
      .filter((team) => team.rosterEntries.length > 0);
  }, [position, search, slot, teams]);

  const totalVisiblePlayers = filteredTeams.reduce((sum, team) => sum + team.rosterEntries.length, 0);

  return (
    <>
      <section className={styles.filtersCard}>
        <div className={styles.filtersGrid}>
          <label className={styles.filterField}>
            Search
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Team or player"
            />
          </label>

          <label className={styles.filterField}>
            Position
            <select value={position} onChange={(event) => setPosition(event.target.value)}>
              <option value="all">All positions</option>
              {positionOptions.map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.filterField}>
            Slot
            <select value={slot} onChange={(event) => setSlot(event.target.value)}>
              <option value="all">All slots</option>
              <option value="starter">Starter</option>
              <option value="roster">Bench</option>
              <option value="taxi">Taxi</option>
              <option value="reserve">Reserve</option>
            </select>
          </label>

          <button
            type="button"
            className={styles.clearButton}
            onClick={() => {
              setSearch("");
              setPosition("all");
              setSlot("all");
            }}
          >
            Clear
          </button>
        </div>

        <p className={styles.resultsLine}>
          Showing {filteredTeams.length} teams and {totalVisiblePlayers} players
        </p>
      </section>

      {filteredTeams.length === 0 ? (
        <section className={styles.emptyCard}>
          <h2>No results</h2>
          <p>Try a different search or reset filters.</p>
        </section>
      ) : (
        <section className={styles.grid}>
          {filteredTeams.map((team) => {
            const latestContractByPlayer = chooseLatestContract(team.contracts);

            return (
              <article key={team.id} className={styles.teamCard}>
                <div className={styles.teamHead}>
                  <div>
                    <p className={styles.kicker}>Roster {team.rosterId}</p>
                    <h2>{team.name}</h2>
                  </div>
                  <Link href={`/teams/${team.id}`} className={styles.detailLink}>
                    Team page
                  </Link>
                </div>

                <ul className={styles.rosterList}>
                  {team.rosterEntries.map((entry) => {
                    const contract = latestContractByPlayer.get(entry.playerId);

                    return (
                      <li key={entry.id} className={styles.row}>
                        <div className={styles.playerBlock}>
                          <strong>{playerName(entry)}</strong>
                          <span>
                            {entry.player.position || "-"} • {entry.player.team || "-"} • {slotLabel(entry.slot)}
                          </span>
                        </div>

                        <div className={styles.contractBlock}>
                          <span>{contract?.contractType || "No contract"}</span>
                          <span>{money(contract?.annualSalary ?? null)}</span>
                          <span>{contract?.status || "-"}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}
