-- CreateTable
CREATE TABLE "League" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT,
    "season" TEXT,
    "status" TEXT,
    "sport" TEXT,
    "syncedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leagueId" TEXT NOT NULL,
    "rosterId" INTEGER NOT NULL,
    "ownerId" TEXT,
    "name" TEXT NOT NULL,
    "avatar" TEXT,
    "startersCount" INTEGER NOT NULL DEFAULT 0,
    "playersCount" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER,
    "losses" INTEGER,
    "ties" INTEGER,
    "pointsFor" REAL,
    "pointsAgainst" REAL,
    "metadataJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Team_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fullName" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "position" TEXT,
    "team" TEXT,
    "yearsExp" INTEGER,
    "age" INTEGER,
    "status" TEXT,
    "fantasyPos" TEXT,
    "searchRank" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "RosterEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leagueId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "slot" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RosterEntry_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RosterEntry_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RosterEntry_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leagueId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "season" INTEGER NOT NULL,
    "teamSleeperRoster" INTEGER NOT NULL,
    "contractType" TEXT,
    "startYear" INTEGER,
    "endYear" INTEGER,
    "annualSalary" REAL,
    "guaranteedAmount" REAL,
    "status" TEXT,
    "notes" TEXT,
    "sourceRowNumber" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Contract_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Contract_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Contract_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SyncRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leagueId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    "message" TEXT,
    "teamsSynced" INTEGER NOT NULL DEFAULT 0,
    "playersSynced" INTEGER NOT NULL DEFAULT 0,
    "rostersSynced" INTEGER NOT NULL DEFAULT 0,
    "contractsSynced" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "SyncRun_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Team_leagueId_rosterId_key" ON "Team"("leagueId", "rosterId");

-- CreateIndex
CREATE INDEX "RosterEntry_leagueId_teamId_idx" ON "RosterEntry"("leagueId", "teamId");

-- CreateIndex
CREATE INDEX "RosterEntry_leagueId_playerId_idx" ON "RosterEntry"("leagueId", "playerId");

-- CreateIndex
CREATE UNIQUE INDEX "RosterEntry_leagueId_teamId_playerId_slot_key" ON "RosterEntry"("leagueId", "teamId", "playerId", "slot");

-- CreateIndex
CREATE INDEX "Contract_leagueId_teamId_idx" ON "Contract"("leagueId", "teamId");

-- CreateIndex
CREATE INDEX "Contract_leagueId_playerId_idx" ON "Contract"("leagueId", "playerId");

-- CreateIndex
CREATE UNIQUE INDEX "Contract_leagueId_season_teamSleeperRoster_playerId_key" ON "Contract"("leagueId", "season", "teamSleeperRoster", "playerId");

-- CreateIndex
CREATE INDEX "SyncRun_leagueId_startedAt_idx" ON "SyncRun"("leagueId", "startedAt");
