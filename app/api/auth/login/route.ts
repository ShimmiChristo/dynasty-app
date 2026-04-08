import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie, signSessionToken, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const loginSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase().trim()),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ message: "Invalid credentials." }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true, tokenVersion: true },
    });

    if (!user) {
      return NextResponse.json({ message: "Invalid credentials." }, { status: 401 });
    }

    const passwordOk = await verifyPassword(password, user.passwordHash);
    if (!passwordOk) {
      return NextResponse.json({ message: "Invalid credentials." }, { status: 401 });
    }

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
    });

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
        },
      },
      { status: 200 },
    );

    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ message: "Unexpected server error." }, { status: 500 });
  }
}