import bcrypt from "bcryptjs";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const SESSION_AUDIENCE = "auth-boilerplate-users";
const SESSION_ISSUER = "auth-boilerplate";

export const SESSION_COOKIE_NAME = "session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const sessionPayloadSchema = z.object({
  sub: z.string().min(1),
  email: z.email(),
  tokenVersion: z.number().int().nonnegative(),
  iat: z.number().int().optional(),
  exp: z.number().int().optional(),
  aud: z.string().optional(),
  iss: z.string().optional(),
});

type SessionPayload = z.infer<typeof sessionPayloadSchema>;

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set and at least 32 characters long.");
  }

  return secret;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signSessionToken(payload: {
  userId: string;
  email: string;
  tokenVersion: number;
}): string {
  return jwt.sign(
    {
      sub: payload.userId,
      email: payload.email,
      tokenVersion: payload.tokenVersion,
    },
    getJwtSecret(),
    {
      algorithm: "HS256",
      expiresIn: SESSION_MAX_AGE_SECONDS,
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
    },
  );
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
    }) as JwtPayload;

    const parsed = sessionPayloadSchema.safeParse(decoded);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUserFromSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      tokenVersion: true,
      createdAt: true,
    },
  });

  if (!user || user.tokenVersion !== payload.tokenVersion) {
    return null;
  }

  return user;
}