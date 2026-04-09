import { prisma } from "@/lib/prisma";

type SleeperLeague = {
  league_id: string;
  name?: string;
  season?: string;
  status?: string;
  sport?: string;
};

type SleeperUser = {
  user_id: string;
  display_name?: string;
  username?: string;
  avatar?: string;
  metadata?: {
    team_name?: string;
  };
};

type SleeperRoster = {
  roster_id: number;
  owner_id?: string;
  players?: string[];
  starters?: string[];
  taxi?: string[];
  reserve?: string[];
  settings?: {
    wins?: number;
    losses?: number;
    ties?: number;
    fpts?: number;
    fpts_against?: number;
  };
  metadata?: Record<string, string | number | boolean | null>;
};

type SleeperPlayer = {
  player_id?: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  position?: string;
  team?: string;
  years_exp?: number;
  age?: number;
  status?: string;
  fantasy_positions?: string[];
  search_rank?: number;
};

type SleeperPlayerMap = Record<string, SleeperPlayer>;

type ContractCsvRow = {
  season: number;
  teamSleeperRoster: number;
  playerId: string;
  contractType: string | null;
  startYear: number | null;
  endYear: number | null;
  annualSalary: number | null;
  guaranteedAmount: number | null;
  status: string | null;
  notes: string | null;
  sourceRowNumber: number;
};

type ContractsParseOptions = {
  forcedTeamSleeperRoster?: number | null;
  playerIdByName?: Map<string, string[]>;
};

export type ContractValidationIssue = {
  rowNumber: number;
  code: string;
  severity: "error" | "warning";
  message: string;
};

export type ContractSheetValidationResult = {
  sheetUrl: string;
  totalRows: number;
  headerRowNumber: number | null;
  presentHeaders: string[];
  missingRequiredHeaders: string[];
  parsedContractRows: number;
  validRows: number;
  invalidRows: number;
  issues: ContractValidationIssue[];
};

export type DynastySyncSummary = {
  job: SyncJobKind;
  leagueId: string;
  teamsSynced: number;
  playersSynced: number;
  rostersSynced: number;
  contractsSynced: number;
  skippedContracts: number;
  syncRunId: string;
};

export type SyncJobKind = "full" | "sleeper" | "contracts";

const DEFAULT_LEAGUE_ID = "1180579971806679040";
const DEFAULT_SHEET_ID = "1ha9ufAI0kIAg3JpXmIYY1UYyvGiFew8o7hm3nL44F9M";

function getLeagueId(): string {
  return process.env.SLEEPER_LEAGUE_ID?.trim() || DEFAULT_LEAGUE_ID;
}

function getContractSheetUrl(): string {
  const direct = process.env.GOOGLE_SHEETS_CONTRACTS_CSV_URL?.trim();
  if (direct) {
    return direct;
  }

  const sheetId = process.env.GOOGLE_SHEETS_CONTRACTS_SHEET_ID?.trim() || DEFAULT_SHEET_ID;
  const gid = process.env.GOOGLE_SHEETS_CONTRACTS_GID?.trim() || "271959753";
  return `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&gid=${gid}`;
}

function toTeamId(leagueId: string, rosterId: number): string {
  return `${leagueId}:${rosterId}`;
}

function parseNumber(value: string | undefined): number | null {
  if (!value) {
    return null;
  }

  const normalized = value.replace(/[$,\s]/g, "").trim();
  if (!normalized) {
    return null;
  }

  const result = Number(normalized);
  return Number.isFinite(result) ? result : null;
}

function parseInteger(value: string | undefined): number | null {
  const parsed = parseNumber(value);
  return parsed === null ? null : Math.trunc(parsed);
}

function parseCsvRows(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const char = content[i];

    if (inQuotes) {
      if (char === '"') {
        const next = content[i + 1];
        if (next === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      continue;
    }

    if (char === ",") {
      row.push(field.trim());
      field = "";
      continue;
    }

    if (char === "\n") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
      continue;
    }

    if (char === "\r") {
      continue;
    }

    field += char;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((line) => line.some((value) => value.length > 0));
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[()]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalizePersonName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ");
}

function buildPlayerNameLookup(players: SleeperPlayerMap): Map<string, string[]> {
  const lookup = new Map<string, string[]>();

  function addName(rawName: string | undefined, playerId: string) {
    if (!rawName) {
      return;
    }

    const key = normalizePersonName(rawName);
    if (!key) {
      return;
    }

    const existing = lookup.get(key) ?? [];
    if (!existing.includes(playerId)) {
      existing.push(playerId);
      lookup.set(key, existing);
    }
  }

  for (const [playerId, player] of Object.entries(players)) {
    addName(player.full_name, playerId);
    const firstLast = [player.first_name, player.last_name].filter(Boolean).join(" ");
    addName(firstLast, playerId);
  }

  return lookup;
}

function parseContractsFromTeamTab(
  rows: string[][],
  headerRowIndex: number,
  headers: string[],
  headerIndex: Map<string, number>,
  defaultSeason: number,
  options: ContractsParseOptions,
): ContractCsvRow[] {
  const rosterId = options.forcedTeamSleeperRoster ?? null;
  const nameLookup = options.playerIdByName;

  if (!rosterId || !nameLookup) {
    return [];
  }

  const nameCol = headerIndex.get("name");
  const lengthCol = headerIndex.get("length");

  if (nameCol === undefined) {
    return [];
  }

  const seasonHeader = String(defaultSeason);
  let seasonAmountCol = headerIndex.get(seasonHeader);
  if (seasonAmountCol === undefined) {
    seasonAmountCol = headers.findIndex((header) => /^\d{4}$/.test(header));
  }

  const parsedRows: ContractCsvRow[] = [];

  rows.slice(headerRowIndex + 1).forEach((row, rowOffset) => {
    const rawName = (row[nameCol] ?? "").trim();
    if (!rawName) {
      return;
    }

    const playerCandidates = nameLookup.get(normalizePersonName(rawName)) ?? [];
    if (playerCandidates.length === 0) {
      return;
    }

    const playerId = playerCandidates[0];
    const rawLength = lengthCol === undefined ? "" : (row[lengthCol] ?? "").trim();
    const years = parseInteger(rawLength);
    const annualSalary =
      seasonAmountCol === undefined ? null : parseNumber((row[seasonAmountCol] ?? "").trim());

    parsedRows.push({
      season: defaultSeason,
      teamSleeperRoster: rosterId,
      playerId,
      contractType: rawLength || null,
      startYear: years !== null && years > 0 ? defaultSeason : null,
      endYear: years !== null && years > 0 ? defaultSeason + years - 1 : null,
      annualSalary,
      guaranteedAmount: null,
      status: null,
      notes: null,
      sourceRowNumber: rowOffset + headerRowIndex + 2,
    });
  });

  return parsedRows;
}

function readColumn(
  row: string[],
  headerIndex: Map<string, number>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const index = headerIndex.get(key);
    if (index === undefined) {
      continue;
    }

    const value = row[index];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }

  return undefined;
}

const REQUIRED_PLAYER_ID_HEADERS = ["player_id", "playerid", "sleeper_player_id"];
const REQUIRED_ROSTER_ID_HEADERS = ["team_sleeper_roster_id", "roster_id", "team_roster_id", "teamid"];

function findContractsHeaderRow(rows: string[][]) {
  for (let i = 0; i < rows.length; i += 1) {
    const candidate = rows[i].map(normalizeHeader);
    const hasPlayerId = REQUIRED_PLAYER_ID_HEADERS.some((header) => candidate.includes(header));
    const hasRosterId = REQUIRED_ROSTER_ID_HEADERS.some((header) => candidate.includes(header));

    if (hasPlayerId && hasRosterId) {
      const headers = candidate;
      const headerIndex = new Map<string, number>();
      headers.forEach((header, index) => {
        headerIndex.set(header, index);
      });

      return {
        headerRowIndex: i,
        headers,
        headerIndex,
      };
    }
  }

  return null;
}

export async function validateContractsSheet(maxIssues = 100): Promise<ContractSheetValidationResult> {
  const sheetUrl = getContractSheetUrl();
  const response = await fetch(sheetUrl, { cache: "no-store" });

  if (!response.ok) {
    throw new Error(`Contracts sheet request failed (${response.status}).`);
  }

  const csv = await response.text();
  const rows = parseCsvRows(csv);
  const issues: ContractValidationIssue[] = [];

  const headerMatch = findContractsHeaderRow(rows);
  if (!headerMatch) {
    const teamTabHeaderIndex = rows.findIndex((row) => {
      const normalized = row.map(normalizeHeader);
      return normalized.includes("position") && normalized.includes("name") && normalized.includes("length");
    });

    if (teamTabHeaderIndex !== -1) {
      const teamName = process.env.GOOGLE_SHEETS_CONTRACTS_TEAM_NAME?.trim() || null;
      return {
        sheetUrl,
        totalRows: rows.length,
        headerRowNumber: teamTabHeaderIndex + 1,
        presentHeaders: rows[teamTabHeaderIndex].map(normalizeHeader),
        missingRequiredHeaders: [],
        parsedContractRows: 0,
        validRows: 0,
        invalidRows: 0,
        issues: [
          {
            rowNumber: teamTabHeaderIndex + 1,
            code: "team_tab_format_detected",
            severity: "warning",
            message:
              "Detected team-tab format (Position/Name/Length). Set GOOGLE_SHEETS_CONTRACTS_TEAM_NAME to the matching Sleeper team.",
          },
          ...(teamName
            ? []
            : [
                {
                  rowNumber: teamTabHeaderIndex + 1,
                  code: "missing_team_name_mapping",
                  severity: "error" as const,
                  message: "Missing GOOGLE_SHEETS_CONTRACTS_TEAM_NAME mapping for this tab.",
                },
              ]),
        ],
      };
    }

    return {
      sheetUrl,
      totalRows: rows.length,
      headerRowNumber: null,
      presentHeaders: [],
      missingRequiredHeaders: ["player_id", "team_sleeper_roster_id"],
      parsedContractRows: 0,
      validRows: 0,
      invalidRows: 0,
      issues: [
        {
          rowNumber: 0,
          code: "header_not_found",
          severity: "error",
          message:
            "Could not find a contracts header row. Add columns like player_id and team_sleeper_roster_id.",
        },
      ],
    };
  }

  const { headerRowIndex, headers, headerIndex } = headerMatch;
  const missingRequiredHeaders = [
    REQUIRED_PLAYER_ID_HEADERS.some((header) => headerIndex.has(header)) ? null : "player_id",
    REQUIRED_ROSTER_ID_HEADERS.some((header) => headerIndex.has(header)) ? null : "team_sleeper_roster_id",
  ].filter(Boolean) as string[];

  let parsedContractRows = 0;
  let validRows = 0;
  let invalidRows = 0;
  const uniqueKeys = new Set<string>();

  rows.slice(headerRowIndex + 1).forEach((row, rowOffset) => {
    const rowNumber = rowOffset + headerRowIndex + 2;

    const playerIdRaw = readColumn(row, headerIndex, REQUIRED_PLAYER_ID_HEADERS);
    const rosterIdRaw = readColumn(row, headerIndex, REQUIRED_ROSTER_ID_HEADERS);
    const seasonRaw = readColumn(row, headerIndex, ["season", "year"]);
    const salaryRaw = readColumn(row, headerIndex, ["annual_salary", "salary", "aav"]);

    const hasAnyValue = row.some((value) => value.trim().length > 0);
    if (!hasAnyValue) {
      return;
    }

    parsedContractRows += 1;
    let rowValid = true;

    if (!playerIdRaw) {
      rowValid = false;
      if (issues.length < maxIssues) {
        issues.push({
          rowNumber,
          code: "missing_player_id",
          severity: "error",
          message: "Missing player_id (Sleeper player ID).",
        });
      }
    }

    const rosterId = parseInteger(rosterIdRaw);
    if (!rosterIdRaw) {
      rowValid = false;
      if (issues.length < maxIssues) {
        issues.push({
          rowNumber,
          code: "missing_team_roster_id",
          severity: "error",
          message: "Missing team_sleeper_roster_id (or roster_id alias).",
        });
      }
    } else if (rosterId === null) {
      rowValid = false;
      if (issues.length < maxIssues) {
        issues.push({
          rowNumber,
          code: "invalid_team_roster_id",
          severity: "error",
          message: `Invalid team_sleeper_roster_id: ${rosterIdRaw}`,
        });
      }
    }

    if (seasonRaw) {
      const season = parseInteger(seasonRaw);
      if (season === null) {
        rowValid = false;
        if (issues.length < maxIssues) {
          issues.push({
            rowNumber,
            code: "invalid_season",
            severity: "error",
            message: `Season must be an integer year: ${seasonRaw}`,
          });
        }
      }
    }

    if (salaryRaw) {
      const salary = parseNumber(salaryRaw);
      if (salary === null) {
        rowValid = false;
        if (issues.length < maxIssues) {
          issues.push({
            rowNumber,
            code: "invalid_salary",
            severity: "warning",
            message: `Salary is not a valid number: ${salaryRaw}`,
          });
        }
      }
    }

    if (playerIdRaw && rosterId !== null) {
      const seasonKey = parseInteger(seasonRaw) ?? 0;
      const uniqueKey = `${seasonKey}:${rosterId}:${playerIdRaw}`;
      if (uniqueKeys.has(uniqueKey)) {
        rowValid = false;
        if (issues.length < maxIssues) {
          issues.push({
            rowNumber,
            code: "duplicate_contract_key",
            severity: "warning",
            message: "Duplicate (season, team roster, player) contract row.",
          });
        }
      } else {
        uniqueKeys.add(uniqueKey);
      }
    }

    if (rowValid) {
      validRows += 1;
    } else {
      invalidRows += 1;
    }
  });

  return {
    sheetUrl,
    totalRows: rows.length,
    headerRowNumber: headerRowIndex + 1,
    presentHeaders: headers,
    missingRequiredHeaders,
    parsedContractRows,
    validRows,
    invalidRows,
    issues,
  };
}

function parseContractsCsv(
  csv: string,
  defaultSeason: number,
  options: ContractsParseOptions = {},
): ContractCsvRow[] {
  const rows = parseCsvRows(csv);
  if (rows.length < 2) {
    return [];
  }

  const headerMatch = findContractsHeaderRow(rows);
  if (!headerMatch) {
    const teamTabHeaderIndex = rows.findIndex((row) => {
      const normalized = row.map(normalizeHeader);
      return normalized.includes("position") && normalized.includes("name") && normalized.includes("length");
    });

    if (teamTabHeaderIndex !== -1) {
      const headers = rows[teamTabHeaderIndex].map(normalizeHeader);
      const headerIndex = new Map<string, number>();
      headers.forEach((header, index) => {
        headerIndex.set(header, index);
      });

      return parseContractsFromTeamTab(
        rows,
        teamTabHeaderIndex,
        headers,
        headerIndex,
        defaultSeason,
        options,
      );
    }

    return [];
  }

  const { headerRowIndex, headerIndex } = headerMatch;

  const contracts: ContractCsvRow[] = [];

  rows.slice(headerRowIndex + 1).forEach((row, rowIndex) => {
    const playerId = readColumn(row, headerIndex, ["player_id", "playerid", "sleeper_player_id"]);
    const teamSleeperRosterText = readColumn(row, headerIndex, [
      "team_sleeper_roster_id",
      "roster_id",
      "team_roster_id",
      "teamid",
    ]);

    if (!playerId || !teamSleeperRosterText) {
      return;
    }

    const teamSleeperRoster = parseInteger(teamSleeperRosterText);
    if (teamSleeperRoster === null) {
      return;
    }

    const seasonText = readColumn(row, headerIndex, ["season", "year"]);
    const season = parseInteger(seasonText) ?? defaultSeason;

    contracts.push({
      season,
      teamSleeperRoster,
      playerId,
      contractType: readColumn(row, headerIndex, ["contract_type", "type"]) ?? null,
      startYear: parseInteger(readColumn(row, headerIndex, ["start_year", "contract_start"])),
      endYear: parseInteger(readColumn(row, headerIndex, ["end_year", "contract_end", "expires_year"])),
      annualSalary: parseNumber(readColumn(row, headerIndex, ["annual_salary", "salary", "aav"])),
      guaranteedAmount: parseNumber(
        readColumn(row, headerIndex, ["guaranteed_amount", "guaranteed", "guaranteed_salary"]),
      ),
      status: readColumn(row, headerIndex, ["status", "contract_status"]) ?? null,
      notes: readColumn(row, headerIndex, ["notes", "comment"]) ?? null,
      sourceRowNumber: rowIndex + headerRowIndex + 2,
    });
  });

  return contracts;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${url}`);
  }

  return (await response.json()) as T;
}

function toAvatarUrl(avatarId: string | undefined): string | null {
  if (!avatarId) {
    return null;
  }

  return `https://sleepercdn.com/avatars/thumbs/${avatarId}`;
}

function pickTeamName(user: SleeperUser | undefined, roster: SleeperRoster): string {
  const customName = user?.metadata?.team_name?.trim();
  if (customName) {
    return customName;
  }

  const displayName = user?.display_name?.trim();
  if (displayName) {
    return displayName;
  }

  const username = user?.username?.trim();
  if (username) {
    return username;
  }

  return `Roster ${roster.roster_id}`;
}

function buildRosterEntries(leagueId: string, teamId: string, roster: SleeperRoster) {
  const entries: Array<{
    leagueId: string;
    teamId: string;
    playerId: string;
    slot: string;
  }> = [];

  // Sleeper's `players` is the canonical roster list.
  // Derive one display slot per player so each player appears once in app views.
  const starterSet = new Set(roster.starters ?? []);
  const taxiSet = new Set(roster.taxi ?? []);
  const reserveSet = new Set(roster.reserve ?? []);

  for (const playerId of roster.players ?? []) {
    let slot = "roster";

    if (starterSet.has(playerId)) {
      slot = "starter";
    } else if (taxiSet.has(playerId)) {
      slot = "taxi";
    } else if (reserveSet.has(playerId)) {
      slot = "reserve";
    }

    entries.push({ leagueId, teamId, playerId, slot });
  }

  return entries;
}

async function fetchSleeperData(leagueId: string) {
  const base = "https://api.sleeper.app/v1";
  const leagueUrl = `${base}/league/${leagueId}`;
  const usersUrl = `${base}/league/${leagueId}/users`;
  const rostersUrl = `${base}/league/${leagueId}/rosters`;
  const playersUrl = `${base}/players/nfl`;

  const [league, users, rosters, players] = await Promise.all([
    fetchJson<SleeperLeague>(leagueUrl),
    fetchJson<SleeperUser[]>(usersUrl),
    fetchJson<SleeperRoster[]>(rostersUrl),
    fetchJson<SleeperPlayerMap>(playersUrl),
  ]);

  return { league, users, rosters, players };
}

export async function runDynastySync(job: SyncJobKind = "full"): Promise<DynastySyncSummary> {
  const leagueId = getLeagueId();

  await prisma.league.upsert({
    where: { id: leagueId },
    update: {},
    create: {
      id: leagueId,
    },
  });

  const syncRun = await prisma.syncRun.create({
    data: {
      leagueId,
      status: "running",
      message: `Sync started (${job})`,
    },
  });

  try {
    const sleeperPromise = fetchSleeperData(leagueId);
    const contractSheetPromise =
      job === "sleeper"
        ? Promise.resolve("")
        : fetch(getContractSheetUrl(), { cache: "no-store" }).then(async (res) => {
            if (!res.ok) {
              throw new Error(`Contracts sheet request failed (${res.status}).`);
            }
            return res.text();
          });

    const [{ league, users, rosters, players }, contractsCsv] = await Promise.all([
      sleeperPromise,
      contractSheetPromise,
    ]);

    const fallbackSeason = parseInteger(league.season) ?? new Date().getFullYear();

    await prisma.league.upsert({
      where: { id: leagueId },
      update: {
        name: league.name ?? null,
        season: league.season ?? null,
        status: league.status ?? null,
        sport: league.sport ?? null,
      },
      create: {
        id: leagueId,
        name: league.name ?? null,
        season: league.season ?? null,
        status: league.status ?? null,
        sport: league.sport ?? null,
      },
    });

    const userById = new Map(users.map((user) => [user.user_id, user]));

    const teams = rosters.map((roster) => {
      const owner = roster.owner_id ? userById.get(roster.owner_id) : undefined;
      return {
        id: toTeamId(leagueId, roster.roster_id),
        leagueId,
        rosterId: roster.roster_id,
        ownerId: roster.owner_id ?? null,
        name: pickTeamName(owner, roster),
        avatar: toAvatarUrl(owner?.avatar),
        startersCount: roster.starters?.length ?? 0,
        playersCount: roster.players?.length ?? 0,
        wins: roster.settings?.wins ?? null,
        losses: roster.settings?.losses ?? null,
        ties: roster.settings?.ties ?? null,
        pointsFor: roster.settings?.fpts ?? null,
        pointsAgainst: roster.settings?.fpts_against ?? null,
        metadataJson: roster.metadata ? JSON.stringify(roster.metadata) : null,
      };
    });

    const configuredTeamName = process.env.GOOGLE_SHEETS_CONTRACTS_TEAM_NAME?.trim() || null;
    const forcedTeamRosterId = configuredTeamName
      ? teams.find((team) => team.name.toLowerCase() === configuredTeamName.toLowerCase())?.rosterId ?? null
      : null;
    const playerIdByName = buildPlayerNameLookup(players);
    const contractRows =
      job === "sleeper"
        ? []
        : parseContractsCsv(contractsCsv, fallbackSeason, {
            forcedTeamSleeperRoster: forcedTeamRosterId,
            playerIdByName,
          });

    for (const team of teams) {
      await prisma.team.upsert({
        where: { id: team.id },
        update: {
          ownerId: team.ownerId,
          name: team.name,
          avatar: team.avatar,
          startersCount: team.startersCount,
          playersCount: team.playersCount,
          wins: team.wins,
          losses: team.losses,
          ties: team.ties,
          pointsFor: team.pointsFor,
          pointsAgainst: team.pointsAgainst,
          metadataJson: team.metadataJson,
        },
        create: team,
      });
    }

    const relevantPlayerIds = new Set<string>();

    if (job !== "contracts") {
      for (const roster of rosters) {
        for (const playerId of roster.players ?? []) {
          relevantPlayerIds.add(playerId);
        }
        for (const playerId of roster.starters ?? []) {
          relevantPlayerIds.add(playerId);
        }
      }
    }

    for (const contract of contractRows) {
      relevantPlayerIds.add(contract.playerId);
    }

    for (const playerId of relevantPlayerIds) {
      const source = players[playerId];
      const fullName = source?.full_name?.trim();
      const firstName = source?.first_name?.trim();
      const lastName = source?.last_name?.trim();
      const fantasyPos = source?.fantasy_positions?.join(",") ?? null;
      const fallbackName = [firstName, lastName].filter(Boolean).join(" ") || null;
      const resolvedName = fullName ?? fallbackName;

      await prisma.player.upsert({
        where: { id: playerId },
        update: {
          fullName: resolvedName,
          firstName: firstName || null,
          lastName: lastName || null,
          position: source?.position ?? null,
          team: source?.team ?? null,
          yearsExp: source?.years_exp ?? null,
          age: source?.age ?? null,
          status: source?.status ?? null,
          fantasyPos,
          searchRank: source?.search_rank ?? null,
        },
        create: {
          id: playerId,
          fullName: resolvedName,
          firstName: firstName || null,
          lastName: lastName || null,
          position: source?.position ?? null,
          team: source?.team ?? null,
          yearsExp: source?.years_exp ?? null,
          age: source?.age ?? null,
          status: source?.status ?? null,
          fantasyPos,
          searchRank: source?.search_rank ?? null,
        },
      });
    }

    let rosterEntries: Array<{
      leagueId: string;
      teamId: string;
      playerId: string;
      slot: string;
    }> = [];

    if (job !== "contracts") {
      rosterEntries = rosters.flatMap((roster) =>
        buildRosterEntries(leagueId, toTeamId(leagueId, roster.roster_id), roster),
      );

      await prisma.$transaction([
        prisma.rosterEntry.deleteMany({ where: { leagueId } }),
        prisma.rosterEntry.createMany({
          data: rosterEntries,
        }),
      ]);
    }

    const teamByRosterId = new Map(teams.map((team) => [team.rosterId, team]));
    let contractsSynced = 0;
    let skippedContracts = 0;

    if (job !== "sleeper") {
      await prisma.contract.deleteMany({ where: { leagueId } });

      for (const contract of contractRows) {
        const team = teamByRosterId.get(contract.teamSleeperRoster);
        if (!team) {
          skippedContracts += 1;
          continue;
        }

        await prisma.contract.upsert({
          where: {
            leagueId_season_teamSleeperRoster_playerId: {
              leagueId,
              season: contract.season,
              teamSleeperRoster: contract.teamSleeperRoster,
              playerId: contract.playerId,
            },
          },
          update: {
            teamId: team.id,
            contractType: contract.contractType,
            startYear: contract.startYear,
            endYear: contract.endYear,
            annualSalary: contract.annualSalary,
            guaranteedAmount: contract.guaranteedAmount,
            status: contract.status,
            notes: contract.notes,
            sourceRowNumber: contract.sourceRowNumber,
          },
          create: {
            leagueId,
            teamId: team.id,
            playerId: contract.playerId,
            season: contract.season,
            teamSleeperRoster: contract.teamSleeperRoster,
            contractType: contract.contractType,
            startYear: contract.startYear,
            endYear: contract.endYear,
            annualSalary: contract.annualSalary,
            guaranteedAmount: contract.guaranteedAmount,
            status: contract.status,
            notes: contract.notes,
            sourceRowNumber: contract.sourceRowNumber,
          },
        });

        contractsSynced += 1;
      }
    }

    await prisma.league.update({
      where: { id: leagueId },
      data: { syncedAt: new Date() },
    });

    await prisma.syncRun.update({
      where: { id: syncRun.id },
      data: {
        status: "success",
        completedAt: new Date(),
        message: `Sync complete (${job})`,
        teamsSynced: teams.length,
        playersSynced: relevantPlayerIds.size,
        rostersSynced: job === "contracts" ? 0 : rosterEntries.length,
        contractsSynced,
      },
    });

    return {
      job,
      leagueId,
      teamsSynced: teams.length,
      playersSynced: relevantPlayerIds.size,
      rostersSynced: job === "contracts" ? 0 : rosterEntries.length,
      contractsSynced,
      skippedContracts,
      syncRunId: syncRun.id,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown sync error.";

    await prisma.syncRun.update({
      where: { id: syncRun.id },
      data: {
        status: "failed",
        completedAt: new Date(),
        message,
      },
    });

    throw error;
  }
}
