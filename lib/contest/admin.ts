import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "codestart_admin";

function signingSecret(): string | null {
  const secret = process.env.CODESTART_SESSION_SECRET?.trim();
  return secret || null;
}

export function adminCodeMatches(input: string): boolean {
  const expected = process.env.CODESTART_ADMIN_CODE ?? "";
  const given = Buffer.from(input);
  const actual = Buffer.from(expected);
  if (given.length === 0 || given.length !== actual.length) return false;
  return timingSafeEqual(given, actual);
}

function adminToken(): string | null {
  const secret = signingSecret();
  if (!secret) return null;
  return createHmac("sha256", secret).update("codestart-admin").digest("base64url");
}

export async function isAdmin(): Promise<boolean> {
  const expected = adminToken();
  if (!expected) return false;
  const jar = await cookies();
  const given = jar.get(COOKIE_NAME)?.value ?? "";
  const actual = Buffer.from(given);
  const wanted = Buffer.from(expected);
  if (actual.length === 0 || actual.length !== wanted.length) return false;
  return timingSafeEqual(actual, wanted);
}

export async function setAdminCookie(): Promise<void> {
  const token = adminToken();
  if (!token) throw new Error("config");
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}
