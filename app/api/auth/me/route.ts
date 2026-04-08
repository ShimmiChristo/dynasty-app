import { NextResponse } from "next/server";
import { getCurrentUserFromSession } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUserFromSession();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(
    {
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
    },
    { status: 200 },
  );
}