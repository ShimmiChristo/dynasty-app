module.exports = [
"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[project]/lib/prisma.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "prisma",
    ()=>prisma
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__ = __turbopack_context__.i("[externals]/@prisma/client [external] (@prisma/client, cjs, [project]/node_modules/@prisma/client)");
;
const globalForPrisma = globalThis;
const prisma = globalForPrisma.prisma ?? new __TURBOPACK__imported__module__$5b$externals$5d2f40$prisma$2f$client__$5b$external$5d$__$2840$prisma$2f$client$2c$__cjs$2c$__$5b$project$5d2f$node_modules$2f40$prisma$2f$client$29$__["PrismaClient"]({
    log: ("TURBOPACK compile-time truthy", 1) ? [
        "warn",
        "error"
    ] : "TURBOPACK unreachable"
});
if ("TURBOPACK compile-time truthy", 1) {
    globalForPrisma.prisma = prisma;
}
}),
"[project]/lib/dynasty-data.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getAllTeamsWithRosters",
    ()=>getAllTeamsWithRosters,
    "getLeagueSnapshot",
    ()=>getLeagueSnapshot,
    "getPublicTeams",
    ()=>getPublicTeams,
    "getTeamWithRoster",
    ()=>getTeamWithRoster
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/prisma.ts [app-route] (ecmascript)");
;
function getLeagueId() {
    return process.env.SLEEPER_LEAGUE_ID?.trim() || "1180579971806679040";
}
function buildTeamIdCandidates(input) {
    const candidates = new Set();
    const queue = [
        input.trim()
    ];
    while(queue.length > 0){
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
        } catch  {
        // Ignore malformed encoding and keep current candidate.
        }
    }
    return [
        ...candidates
    ];
}
async function findTeamRecord(teamId) {
    const leagueId = getLeagueId();
    const candidates = buildTeamIdCandidates(teamId);
    const rosterIdCandidate = Number.parseInt(teamId, 10);
    const predicates = [
        {
            id: {
                in: candidates
            }
        }
    ];
    if (Number.isFinite(rosterIdCandidate)) {
        predicates.push({
            leagueId,
            rosterId: rosterIdCandidate
        });
    }
    return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].team.findFirst({
        where: {
            OR: predicates
        },
        select: {
            id: true
        }
    });
}
async function getLeagueSnapshot() {
    const leagueId = getLeagueId();
    const league = await __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].league.findUnique({
        where: {
            id: leagueId
        },
        include: {
            teams: {
                orderBy: [
                    {
                        pointsFor: "desc"
                    },
                    {
                        wins: "desc"
                    },
                    {
                        rosterId: "asc"
                    }
                ]
            },
            syncRuns: {
                orderBy: {
                    startedAt: "desc"
                },
                take: 1
            }
        }
    });
    return league;
}
async function getTeamWithRoster(teamId) {
    const teamRecord = await findTeamRecord(teamId);
    if (!teamRecord) {
        return null;
    }
    return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].team.findUnique({
        where: {
            id: teamRecord.id
        },
        include: {
            contracts: {
                include: {
                    player: true
                },
                orderBy: [
                    {
                        season: "desc"
                    },
                    {
                        endYear: "desc"
                    }
                ]
            },
            rosterEntries: {
                include: {
                    player: true
                },
                orderBy: [
                    {
                        slot: "asc"
                    },
                    {
                        player: {
                            searchRank: "asc"
                        }
                    },
                    {
                        player: {
                            fullName: "asc"
                        }
                    }
                ]
            },
            league: true
        }
    });
}
async function getPublicTeams() {
    const leagueId = getLeagueId();
    return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].team.findMany({
        where: {
            leagueId
        },
        orderBy: [
            {
                pointsFor: "desc"
            },
            {
                wins: "desc"
            },
            {
                rosterId: "asc"
            }
        ]
    });
}
async function getAllTeamsWithRosters() {
    const leagueId = getLeagueId();
    return __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$prisma$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["prisma"].team.findMany({
        where: {
            leagueId
        },
        include: {
            contracts: {
                orderBy: [
                    {
                        season: "desc"
                    },
                    {
                        endYear: "desc"
                    }
                ]
            },
            rosterEntries: {
                include: {
                    player: true
                },
                orderBy: [
                    {
                        slot: "asc"
                    },
                    {
                        player: {
                            searchRank: "asc"
                        }
                    },
                    {
                        player: {
                            fullName: "asc"
                        }
                    }
                ]
            }
        },
        orderBy: [
            {
                pointsFor: "desc"
            },
            {
                wins: "desc"
            },
            {
                rosterId: "asc"
            }
        ]
    });
}
}),
"[project]/app/api/public/teams/[teamId]/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dynasty$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/dynasty-data.ts [app-route] (ecmascript)");
;
;
async function GET(_request, ctx) {
    const { teamId } = await ctx.params;
    const team = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$dynasty$2d$data$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getTeamWithRoster"])(teamId);
    if (!team) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            message: "Team not found."
        }, {
            status: 404
        });
    }
    const contractByPlayer = new Map(team.contracts.map((contract)=>[
            contract.playerId,
            contract
        ]));
    const roster = team.rosterEntries.map((entry)=>({
            id: entry.id,
            slot: entry.slot,
            player: entry.player,
            contract: contractByPlayer.get(entry.playerId) ?? null
        }));
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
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
            pointsAgainst: team.pointsAgainst
        },
        roster
    }, {
        status: 200
    });
}
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__0n-612x._.js.map