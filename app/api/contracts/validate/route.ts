import { NextResponse } from "next/server";
import { getCurrentUserFromSession } from "@/lib/auth";
import { validateContractsSheet } from "@/lib/dynasty-sync";

function isAuthorizedBySharedSecret(request: Request): boolean {
  const secret = process.env.SYNC_SHARED_SECRET?.trim();
  if (!secret) {
    return false;
  }

  const provided = request.headers.get("x-sync-token")?.trim();
  return Boolean(provided && provided === secret);
}

export async function GET(request: Request) {
  const sessionUser = await getCurrentUserFromSession();
  const authorizedBySecret = isAuthorizedBySharedSecret(request);

  if (!sessionUser && !authorizedBySecret) {
    return NextResponse.json(
      { message: "Unauthorized. Sign in or provide x-sync-token." },
      { status: 401 },
    );
  }

  const url = new URL(request.url);
  const maxIssuesParam = Number(url.searchParams.get("maxIssues") || "100");
  const maxIssues = Number.isFinite(maxIssuesParam)
    ? Math.min(Math.max(Math.trunc(maxIssuesParam), 1), 500)
    : 100;

  try {
    const result = await validateContractsSheet(maxIssues);
    return NextResponse.json({ result }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Validation failed.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
