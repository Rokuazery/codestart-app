import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "codestart_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
const REJOIN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export type Session = {
  id: string;
  name: string;
};

export function normalizeName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 24) return null;
  if (!/^[\p{L}\p{N} ]+$/u.test(name)) return null;
  return name;
}

export function nameKey(name: string): string {
  return name.toLocaleLowerCase();
}

export function eventCodeMatches(input: string): boolean {
  const expected = process.env.CODESTART_EVENT_CODE ?? "";
  const given = Buffer.from(input);
  const actual = Buffer.from(expected);
  if (given.length === 0 || given.length !== actual.length) return false;
  return timingSafeEqual(given, actual);
}

export function createRejoinCode(): string {
  const bytes = randomBytes(8);
  return Array.from(bytes, (byte) => REJOIN_ALPHABET[byte % REJOIN_ALPHABET.length]).join("");
}

export function hashRejoinCode(code: string): string {
  return createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

export function rejoinCodeMatches(code: string, hash: string): boolean {
  const given = Buffer.from(hashRejoinCode(code));
  const actual = Buffer.from(hash);
  if (given.length !== actual.length) return false;
  return timingSafeEqual(given, actual);
}

function signingSecret(): string | null {
  const secret = process.env.CODESTART_SESSION_SECRET?.trim();
  return secret || null;
}

export function signSession(session: Session): string | null {
  const secret = signingSecret();
  if (!secret) return null;
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function readSessionToken(token: string | undefined): Session | null {
  const secret = signingSecret();
  if (!token || !secret) return null;
  const separator = token.lastIndexOf(".");
  if (separator <= 0) return null;
  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<Session>;
    if (typeof parsed.id !== "string" || typeof parsed.name !== "string") return null;
    if (!/^[0-9a-f-]{36}$/i.test(parsed.id)) return null;
    return { id: parsed.id, name: parsed.name };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return readSessionToken(jar.get(COOKIE_NAME)?.value);
}

export async function setSession(session: Session): Promise<void> {
  const token = signSession(session);
  if (!token) throw new Error("config");
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, sessionCookieOptions(SESSION_MAX_AGE));
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_NAME, "", sessionCookieOptions(0));
}

export function expiredSessionCookie() {
  return { name: COOKIE_NAME, options: sessionCookieOptions(0) };
}

export function contestWindow(now = Date.now()): "open" | "before" | "after" | "unconfigured" {
  const start = Date.parse(process.env.CODESTART_STARTS_AT ?? "");
  const end = Date.parse(process.env.CODESTART_ENDS_AT ?? "");
  if (!Number.isFinite(start) || !Number.isFinite(end)) return "unconfigured";
  if (now < start) return "before";
  if (now > end) return "after";
  return "open";
}
