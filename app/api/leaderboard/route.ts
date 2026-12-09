import { rankContestants } from "@/lib/contest/score";
import { listProblems } from "@/lib/problems/load";
import { supabaseAdmin } from "@/lib/supabase/admin";

type Cache = {
  at: number;
  rows: { rank: number; name: string; solved: number; penalty: number; bonus: number }[];
};

let cache: Cache | null = null;
const CACHE_MS = 15_000;

export function clearLeaderboardCache(): void {
  cache = null;
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_MS) {
    return Response.json({ rows: cache.rows }, { headers: { "Cache-Control": "public, max-age=15" } });
  }

  const startsAt = Date.parse(process.env.CODESTART_STARTS_AT ?? "");
  if (!Number.isFinite(startsAt)) {
    return Response.json({ error: "The contest window is not configured." }, { status: 500 });
  }

  try {
    const supabase = supabaseAdmin();
    const [{ data: contestants, error: contestantError }, { data: submissions, error: submissionError }] = await Promise.all([
      supabase.from("contestants").select("id, display_name"),
      supabase.from("submissions").select("contestant_id, problem_slug, verdict, created_at").neq("verdict", "pending"),
    ]);
    if (contestantError || submissionError) {
      return Response.json({ error: "Could not load the leaderboard." }, { status: 502 });
    }

    const rows = rankContestants(
      (contestants ?? []).map((row) => ({ id: row.id, name: row.display_name })),
      (submissions ?? []).map((row) => ({
        contestantId: row.contestant_id,
        problemSlug: row.problem_slug,
        verdict: row.verdict,
        createdAt: row.created_at,
      })),
      startsAt,
      new Set(listProblems().filter((problem) => problem.bonus).map((problem) => problem.slug)),
    );
    const published = rows.map((row) => ({
      rank: row.rank,
      name: row.name,
      solved: row.solved,
      penalty: row.penalty,
      bonus: row.bonus,
    }));
    cache = { at: now, rows: published };
    return Response.json({ rows: published }, { headers: { "Cache-Control": "public, max-age=15" } });
  } catch {
    return Response.json({ error: "Contest storage is not configured." }, { status: 500 });
  }
}
