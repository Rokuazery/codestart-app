import { cookies } from "next/headers";
import { C_LANGUAGE_ID, executeProgram, Judge0Error } from "@/lib/judge0/execute";
import {
  RUN_LIMIT,
  RUN_WINDOW_MS,
  runLimitMessage,
  readRunQuota,
  runQuotaCookieName,
  runsRemaining,
  signRunQuota,
} from "@/lib/judge0/run-quota";
import { requireLiveSession } from "@/lib/contest/live-session";

const MAX_SOURCE_CHARS = 64 * 1024;
const MAX_STDIN_CHARS = 16 * 1024;

function judgeError(error: unknown, remaining: number): Response {
  if (error instanceof Judge0Error) {
    if (error.code === "config") {
      return Response.json({ error: "Judge0 is not configured on the server.", remaining }, { status: 500 });
    }
    if (error.code === "auth") {
      return Response.json({ error: "Judge0 rejected the server credentials.", remaining }, { status: 502 });
    }
    if (error.code === "rate") {
      return Response.json({ error: "Judge0 rate limit reached. Try again shortly.", remaining }, { status: 429 });
    }
  }
  return Response.json({ error: "Execution failed.", remaining }, { status: 502 });
}

export async function POST(request: Request) {
  const session = await requireLiveSession();
  if (!session) return Response.json({ error: "Join the contest first." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid request." }, { status: 400 });

  const { sourceCode, stdin } = body as { sourceCode?: unknown; stdin?: unknown };
  if (typeof sourceCode !== "string" || sourceCode.length === 0 || sourceCode.length > MAX_SOURCE_CHARS) {
    return Response.json({ error: "Source code is missing or too large." }, { status: 400 });
  }
  const input = typeof stdin === "string" ? stdin : "";
  if (input.length > MAX_STDIN_CHARS) {
    return Response.json({ error: "Input is too large." }, { status: 400 });
  }

  const jar = await cookies();
  const quota = readRunQuota(jar.get(runQuotaCookieName())?.value);
  if (quota.used >= RUN_LIMIT) {
    const retryAfterSeconds = Math.max(1, Math.ceil((quota.resetAt - Date.now()) / 1000));
    return Response.json(
      { error: runLimitMessage(), remaining: 0 },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
    );
  }

  const nextQuota = { used: quota.used + 1, resetAt: quota.resetAt };
  const token = signRunQuota(nextQuota);
  if (!token) return Response.json({ error: "Judge0 is not configured on the server." }, { status: 500 });
  jar.set(runQuotaCookieName(), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.ceil(RUN_WINDOW_MS / 1000),
  });

  try {
    const result = await executeProgram({ sourceCode, stdin: input, languageId: C_LANGUAGE_ID });
    const output = [result.stdout, result.stderr, result.compileOutput, result.message].filter(Boolean).join("\n");
    return Response.json({
      output: output || "Program finished with no output.",
      status: result.status.description,
      remaining: runsRemaining(nextQuota),
    });
  } catch (error) {
    console.error("Judge0 run failed", error instanceof Judge0Error ? error.code : "unknown");
    return judgeError(error, runsRemaining(nextQuota));
  }
}
