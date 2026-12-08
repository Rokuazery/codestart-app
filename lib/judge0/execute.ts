import type { ExecutionResult } from "@/lib/judge0/types";

/** C (GCC 14.1.0) on Judge0 CE. */
export const C_LANGUAGE_ID = 103;

const ALLOWED_LANGUAGE_IDS = new Set([C_LANGUAGE_ID]);

/** In Queue and Processing are the only non-terminal Judge0 statuses. */
const PENDING_STATUS_IDS = new Set([1, 2]);

/** This RapidAPI host has enable_wait_result disabled, so each run is create + poll. */
const POLL_DELAYS_MS = [0, 400, 700, 1000, 1200, 1500, 2000];

export class Judge0Error extends Error {
  constructor(readonly code: "config" | "auth" | "rate" | "upstream") {
    super(code);
    this.name = "Judge0Error";
  }
}

type SubmissionResponse = {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  status?: { id: number; description: string };
  time: string | null;
  memory: number | null;
};

function apiHost(): string {
  const host = process.env.JUDGE0_API_HOST?.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (!host || !/^[a-z0-9.-]+$/i.test(host)) {
    throw new Judge0Error("config");
  }
  return host;
}

function encode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64");
}

function decode(value: string | null): string | null {
  if (!value) return null;
  return Buffer.from(value, "base64").toString("utf8");
}

async function judge0(path: string, init?: RequestInit): Promise<Response> {
  const host = apiHost();
  const key = process.env.JUDGE0_API_KEY?.trim();
  if (!key) throw new Judge0Error("config");

  let response: Response;
  try {
    response = await fetch(`https://${host}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "x-rapidapi-key": key,
        "x-rapidapi-host": host,
      },
      cache: "no-store",
    });
  } catch {
    throw new Judge0Error("upstream");
  }

  if (response.status === 401 || response.status === 403) throw new Judge0Error("auth");
  if (response.status === 429) throw new Judge0Error("rate");
  return response;
}

function toResult(submission: SubmissionResponse): ExecutionResult {
  if (!submission.status) throw new Judge0Error("upstream");

  return {
    status: submission.status,
    stdout: decode(submission.stdout),
    stderr: decode(submission.stderr),
    compileOutput: decode(submission.compile_output),
    message: decode(submission.message),
    time: submission.time,
    memory: submission.memory,
  };
}

async function createSubmission(sourceCode: string, stdin: string, languageId: number): Promise<string> {
  const response = await judge0("/submissions?base64_encoded=true", {
    method: "POST",
    body: JSON.stringify({
      language_id: languageId,
       "compiler_options": "-lm",
      source_code: encode(sourceCode),
      stdin: encode(stdin),
    }),
  });

  if (!response.ok) throw new Judge0Error("upstream");

  const created = (await response.json()) as { token?: string };
  if (!created.token || !/^[a-f0-9-]{36}$/i.test(created.token)) {
    throw new Judge0Error("upstream");
  }

  return created.token;
}

export type BatchCase = {
  stdin: string;
  expectedOutput: string;
};

export type BatchCaseResult = {
  statusId: number;
  compileOutput: string | null;
  message: string | null;
};

async function getSubmission(token: string): Promise<SubmissionResponse> {
  const response = await judge0(
    `/submissions/${token}?base64_encoded=true&fields=stdout,stderr,compile_output,message,status,time,memory`,
  );

  if (!response.ok) throw new Judge0Error("upstream");
  return (await response.json()) as SubmissionResponse;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function executeProgram(input: {
  sourceCode: string;
  stdin: string;
  languageId: number;
}): Promise<ExecutionResult> {
  if (!ALLOWED_LANGUAGE_IDS.has(input.languageId)) {
    throw new Judge0Error("upstream");
  }

  const token = await createSubmission(input.sourceCode, input.stdin, input.languageId);
  let latest: SubmissionResponse | null = null;

  for (const delay of POLL_DELAYS_MS) {
    if (delay > 0) await sleep(delay);
    latest = await getSubmission(token);
    if (!latest.status || !PENDING_STATUS_IDS.has(latest.status.id)) {
      return toResult(latest);
    }
  }

  if (!latest) throw new Judge0Error("upstream");
  return toResult(latest);
}

export async function executeBatch(sourceCode: string, cases: BatchCase[]): Promise<BatchCaseResult[]> {
  if (cases.length === 0) return [];

  const response = await judge0("/submissions/batch?base64_encoded=true", {
    method: "POST",
    body: JSON.stringify({
      submissions: cases.map((item) => ({
        language_id: C_LANGUAGE_ID,
        source_code: encode(sourceCode),"compiler_options": "-lm",
        stdin: encode(item.stdin),
        expected_output: encode(item.expectedOutput),
      })),
    }),
  });

  if (!response.ok) throw new Judge0Error("upstream");
  const created = (await response.json()) as { token?: string }[];
  if (!Array.isArray(created) || created.length !== cases.length) throw new Judge0Error("upstream");

  const tokens = created.map((item) => item.token ?? "");
  if (tokens.some((token) => !/^[a-f0-9-]{36}$/i.test(token))) throw new Judge0Error("upstream");

  let latest: SubmissionResponse[] = [];
  for (const delay of POLL_DELAYS_MS) {
    if (delay > 0) await sleep(delay);
    const poll = await judge0(
      `/submissions/batch?tokens=${tokens.join(",")}&base64_encoded=true&fields=status,compile_output,message`,
    );
    if (!poll.ok) throw new Judge0Error("upstream");
    const body = (await poll.json()) as { submissions?: SubmissionResponse[] } | SubmissionResponse[];
    latest = Array.isArray(body) ? body : (body.submissions ?? []);
    if (
      latest.length === tokens.length &&
      latest.every((item) => item.status && !PENDING_STATUS_IDS.has(item.status.id))
    ) {
      break;
    }
  }

  if (latest.length !== tokens.length || latest.some((item) => !item.status || PENDING_STATUS_IDS.has(item.status.id))) {
    throw new Judge0Error("upstream");
  }
  return latest.map((item) => ({
    statusId: item.status?.id ?? 0,
    compileOutput: decode(item.compile_output),
    message: decode(item.message),
  }));
}

export function verdictFromCases(cases: BatchCaseResult[]): {
  verdict: "accepted" | "wrong_answer" | "compilation_error" | "time_limit" | "runtime_error";
  compileOutput: string | null;
} {
  const compile = cases.find((item) => item.statusId === 6);
  if (compile) return { verdict: "compilation_error", compileOutput: compile.compileOutput || compile.message };
  if (cases.some((item) => item.statusId === 5)) return { verdict: "time_limit", compileOutput: null };
  if (cases.some((item) => item.statusId >= 7 || item.statusId === 0)) return { verdict: "runtime_error", compileOutput: null };
  if (cases.some((item) => item.statusId === 4)) return { verdict: "wrong_answer", compileOutput: null };
  if (cases.every((item) => item.statusId === 3)) return { verdict: "accepted", compileOutput: null };
  return { verdict: "runtime_error", compileOutput: null };
}
