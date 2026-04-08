import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, setSessionCookie, signSessionToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const registerSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase().trim()),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be at most 128 characters."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ message: "Invalid input." }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing) {
      return NextResponse.json({ message: "Email is already registered." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email, passwordHash },
      select: { id: true, email: true, tokenVersion: true },
    });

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
      { status: 201 },
    );

    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ message: "Unexpected server error." }, { status: 500 });
  }
}