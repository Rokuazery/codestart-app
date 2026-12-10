import { retainContestantSources } from "@/lib/contest/admin-board";
import { contestWindow } from "@/lib/contest/session";
import { requireLiveSession } from "@/lib/contest/live-session";
import { executeBatch, Judge0Error, verdictFromCases } from "@/lib/judge0/execute";
import { readHiddenTests } from "@/lib/problems/load";
import { supabaseAdmin } from "@/lib/supabase/admin";

const MAX_SOURCE_CHARS = 64 * 1024;
const SUBMISSION_LIMIT = 5;

export async function POST(request: Request) {
  const session = await requireLiveSession();
  if (!session) return Response.json({ error: "Join the contest first." }, { status: 401 });

  const window = contestWindow();
  if (window !== "open") {
    const error =
      window === "before"
        ? "The contest has not started."
        : window === "after"
          ? "The contest has ended."
          : "The contest window is not configured.";
    return Response.json({ error }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid request." }, { status: 400 });

  const { sourceCode, slug } = body as { sourceCode?: unknown; slug?: unknown };
  if (typeof slug !== "string" || !/^[a-z0-9-]+$/.test(slug)) {
    return Response.json({ error: "Unknown problem." }, { status: 400 });
  }
  if (typeof sourceCode !== "string" || sourceCode.length === 0 || sourceCode.length > MAX_SOURCE_CHARS) {
    return Response.json({ error: "Source code is missing or too large." }, { status: 400 });
  }

  let tests;
  try {
    tests = readHiddenTests(slug);
  } catch {
    return Response.json({ error: "Unknown problem." }, { status: 404 });
  }
  if (tests.length === 0) return Response.json({ error: "This problem has no hidden tests." }, { status: 500 });

  let submissionId: string | null = null;
  try {
    const supabase = supabaseAdmin();
    const { data: claimed, error: claimError } = await supabase.rpc("begin_submission", {
      p_contestant: session.id,
      p_slug: slug,
    });
    if (claimError) return Response.json({ error: "Could not record the submission." }, { status: 502 });
    if (!claimed) {
      return Response.json(
        { error: `Submission limit reached. ${SUBMISSION_LIMIT} submits for this problem.`, used: SUBMISSION_LIMIT },
        { status: 429 },
      );
    }
    submissionId = claimed as string;

    const results = await executeBatch(
      sourceCode,
      tests.map((test) => ({ stdin: test.input, expectedOutput: test.output })),
    );
    const outcome = verdictFromCases(results);
    const { error: updateError } = await supabase
      .from("submissions")
      .update({ verdict: outcome.verdict, source_code: sourceCode })
      .eq("id", submissionId);
    if (updateError) throw new Error("update");
    await retainContestantSources(session.id);

    const { count } = await supabase
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("contestant_id", session.id)
      .eq("problem_slug", slug);

    return Response.json({
      verdict: outcome.verdict,
      compileOutput: outcome.verdict === "compilation_error" ? outcome.compileOutput : null,
      used: count ?? SUBMISSION_LIMIT,
    });
  } catch (error) {
    if (submissionId) {
      const supabase = supabaseAdmin();
      await supabase.from("submissions").delete().eq("id", submissionId).eq("verdict", "pending");
    }
    console.error("Judge0 submit failed", error instanceof Judge0Error ? error.code : "unknown");
    if (error instanceof Judge0Error && error.code === "rate") {
      return Response.json({ error: "Judge0 rate limit reached. Try again shortly." }, { status: 429 });
    }
    return Response.json({ error: "Execution failed." }, { status: 502 });
  }
}
