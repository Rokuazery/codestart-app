import { createHash, createHmac, timingSafeEqual } from "crypto";

export const RUN_LIMIT = 10;
export const RUN_WINDOW_MS = 5 * 60 * 1000;

export function runLimitMessage(): string {
  const minutes = RUN_WINDOW_MS / 60_000;
  return `Run limit reached. ${RUN_LIMIT} runs every ${minutes} minutes.`;
}

const COOKIE_NAME = "run_quota";

export type RunQuota = {
  used: number;
  resetAt: number;
};

export function runQuotaCookieName(): string {
  return COOKIE_NAME;
}

function signingKey(): Buffer | null {
  const key = process.env.JUDGE0_API_KEY?.trim();
  if (!key) return null;
  return createHash("sha256").update(`codestart-run-quota:${key}`).digest();
}

function freshQuota(now: number): RunQuota {
  return { used: 0, resetAt: now + RUN_WINDOW_MS };
}

export function runsRemaining(quota: RunQuota): number {
  return Math.max(0, RUN_LIMIT - quota.used);
}

export function signRunQuota(quota: RunQuota): string | null {
  const key = signingKey();
  if (!key) return null;
  const payload = Buffer.from(JSON.stringify(quota)).toString("base64url");
  const signature = createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function readRunQuota(token: string | undefined, now = Date.now()): RunQuota {
  const empty = freshQuota(now);
  const key = signingKey();
  if (!token || !key) return empty;

  const separator = token.lastIndexOf(".");
  if (separator <= 0) return empty;
  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expected = createHmac("sha256", key).update(payload).digest("base64url");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return empty;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<RunQuota>;
    if (typeof parsed.used !== "number" || typeof parsed.resetAt !== "number") return empty;
    if (!Number.isFinite(parsed.used) || parsed.used < 0 || now >= parsed.resetAt) return empty;
    return { used: Math.min(parsed.used, RUN_LIMIT), resetAt: parsed.resetAt };
  } catch {
    return empty;
  }
}
