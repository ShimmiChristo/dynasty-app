"use client";

import { useMemo, useState } from "react";
import styles from "./SyncAdminPanel.module.css";

type SyncJobKind = "full" | "sleeper" | "contracts";

type SyncRunInfo = {
  id: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  message: string | null;
  teamsSynced: number;
  playersSynced: number;
  rostersSynced: number;
  contractsSynced: number;
};

type SyncStatus = {
  leagueId: string;
  league: {
    id: string;
    name: string | null;
    season: string | null;
    status: string | null;
    syncedAt: string | null;
  } | null;
  latestRun: SyncRunInfo | null;
  tableCounts: {
    teams: number;
    players: number;
    rosters: number;
    contracts: number;
  };
};

type SyncSummary = {
  summary: {
    job: SyncJobKind;
    leagueId: string;
    teamsSynced: number;
    playersSynced: number;
    rostersSynced: number;
    contractsSynced: number;
    skippedContracts: number;
    syncRunId: string;
  };
};

type ContractValidationResult = {
  result: {
    sheetUrl: string;
    totalRows: number;
    headerRowNumber: number | null;
    presentHeaders: string[];
    missingRequiredHeaders: string[];
    parsedContractRows: number;
    validRows: number;
    invalidRows: number;
    issues: Array<{
      rowNumber: number;
      code: string;
      severity: "error" | "warning";
      message: string;
    }>;
  };
};

type SyncAdminPanelProps = {
  initialStatus: SyncStatus;
};

const JOBS: Array<{ key: SyncJobKind; label: string; description: string }> = [
  {
    key: "full",
    label: "Run Full Sync",
    description: "Sleeper + contracts sheet",
  },
  {
    key: "sleeper",
    label: "Run Sleeper Sync",
    description: "League, teams, players, rosters",
  },
  {
    key: "contracts",
    label: "Run Contracts Sync",
    description: "Contracts sheet only",
  },
];

export function SyncAdminPanel({ initialStatus }: SyncAdminPanelProps) {
  const [status, setStatus] = useState<SyncStatus>(initialStatus);
  const [isLoading, setIsLoading] = useState<SyncJobKind | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [lastResult, setLastResult] = useState<SyncSummary["summary"] | null>(null);
  const [validation, setValidation] = useState<ContractValidationResult["result"] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const summaryText = useMemo(() => {
    if (!lastResult) {
      return null;
    }

    return `${lastResult.job.toUpperCase()} done: teams ${lastResult.teamsSynced}, players ${lastResult.playersSynced}, rosters ${lastResult.rostersSynced}, contracts ${lastResult.contractsSynced}, skipped ${lastResult.skippedContracts}`;
  }, [lastResult]);

  async function refreshStatus() {
    const response = await fetch("/api/sync", {
      method: "GET",
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to refresh sync status.");
    }

    const payload = (await response.json()) as SyncStatus;
    setStatus(payload);
  }

  async function runJob(job: SyncJobKind) {
    setError(null);
    setIsLoading(job);

    try {
      const response = await fetch(`/api/sync?job=${job}`, {
        method: "POST",
      });

      const payload = (await response.json()) as SyncSummary | { message?: string };

      if (!response.ok || !("summary" in payload)) {
        const message = "message" in payload ? payload.message : "Sync request failed.";
        throw new Error(message || "Sync request failed.");
      }

      setLastResult(payload.summary);
      await refreshStatus();
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "Unexpected sync error.");
    } finally {
      setIsLoading(null);
    }
  }

  async function runValidation() {
    setError(null);
    setIsValidating(true);

    try {
      const response = await fetch("/api/contracts/validate?maxIssues=60", {
        method: "GET",
      });

      const payload = (await response.json()) as ContractValidationResult | { message?: string };

      if (!response.ok || !("result" in payload)) {
        const message = "message" in payload ? payload.message : "Validation request failed.";
        throw new Error(message || "Validation request failed.");
      }

      setValidation(payload.result);
    } catch (validationError) {
      setError(validationError instanceof Error ? validationError.message : "Unexpected validation error.");
    } finally {
      setIsValidating(false);
    }
  }

  const latestRun = status.latestRun;

  return (
    <section className={styles.panel}>
      <div className={styles.headingRow}>
        <h2>Sync Jobs</h2>
        <button type="button" onClick={() => refreshStatus()} className={styles.refreshButton}>
          Refresh
        </button>
      </div>

      <p className={styles.subtext}>Run targeted updates from Sleeper and Google Sheets.</p>

      <div className={styles.buttonGrid}>
        {JOBS.map((job) => (
          <button
            key={job.key}
            type="button"
            className={styles.jobButton}
            disabled={isLoading !== null}
            onClick={() => runJob(job.key)}
          >
            <strong>{isLoading === job.key ? "Running..." : job.label}</strong>
            <span>{job.description}</span>
          </button>
        ))}
      </div>

      <div className={styles.validatorRow}>
        <button
          type="button"
          className={styles.validateButton}
          disabled={isLoading !== null || isValidating}
          onClick={() => runValidation()}
        >
          {isValidating ? "Validating..." : "Validate Contracts Sheet"}
        </button>
      </div>

      {summaryText ? <p className={styles.ok}>{summaryText}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}

      {validation ? (
        <div className={styles.validationBox}>
          <h3>Contracts Validator</h3>
          <p>Rows scanned: {validation.totalRows}</p>
          <p>Header row: {validation.headerRowNumber ?? "not found"}</p>
          <p>
            Parsed rows: {validation.parsedContractRows} • Valid: {validation.validRows} • Invalid:{" "}
            {validation.invalidRows}
          </p>
          <p>
            Missing required headers: {validation.missingRequiredHeaders.length > 0
              ? validation.missingRequiredHeaders.join(", ")
              : "none"}
          </p>
          {validation.issues.length > 0 ? (
            <ul className={styles.issueList}>
              {validation.issues.map((issue, index) => (
                <li key={`${issue.rowNumber}-${issue.code}-${index}`}>
                  <strong>{issue.severity.toUpperCase()}</strong> row {issue.rowNumber}: {issue.message}
                </li>
              ))}
            </ul>
          ) : (
            <p>No issues found in sampled rows.</p>
          )}
        </div>
      ) : null}

      <div className={styles.metaGrid}>
        <div>
          <h3>League</h3>
          <p>ID: {status.leagueId}</p>
          <p>Name: {status.league?.name || "-"}</p>
          <p>Season: {status.league?.season || "-"}</p>
        </div>

        <div>
          <h3>Latest Run</h3>
          <p>Status: {latestRun?.status || "none"}</p>
          <p>Started: {latestRun ? new Date(latestRun.startedAt).toLocaleString() : "-"}</p>
          <p>Message: {latestRun?.message || "-"}</p>
        </div>

        <div>
          <h3>DB Counts</h3>
          <p>Teams: {status.tableCounts.teams}</p>
          <p>Players: {status.tableCounts.players}</p>
          <p>Rosters: {status.tableCounts.rosters}</p>
          <p>Contracts: {status.tableCounts.contracts}</p>
        </div>
      </div>
    </section>
  );
}
