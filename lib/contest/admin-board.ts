import { rankContestants } from "@/lib/contest/score";
import { sourceIdsToKeep, STORED_SOURCE_LIMIT, type StoredSubmission } from "@/lib/contest/source-store";
import { listProblems } from "@/lib/problems/load";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type AdminProblemCode = {
  slug: string;
  title: string;
  bonus: boolean;
  verdict: string | null;
  source: string | null;
};

export type AdminContestant = {
  rank: number;
  name: string;
  solved: number;
  penalty: number;
  bonus: number;
  problems: AdminProblemCode[];
};

const TOP_VISIBLE = 5;

export async function retainContestantSources(contestantId: string): Promise<void> {
  const supabase = supabaseAdmin();
  const { data, error } = await supabase
    .from("submissions")
    .select("id, problem_slug, verdict, created_at, source_code")
    .eq("contestant_id", contestantId)
    .not("source_code", "is", null);
  if (error || !data || data.length <= STORED_SOURCE_LIMIT) return;

  const rows: StoredSubmission[] = data.map((row) => ({
    id: row.id,
    problemSlug: row.problem_slug,
    verdict: row.verdict,
    createdAt: row.created_at,
    sourceCode: row.source_code,
  }));
  const keep = sourceIdsToKeep(rows);
  const drop = rows.filter((row) => !keep.has(row.id)).map((row) => row.id);
  if (drop.length === 0) return;
  await supabase.from("submissions").update({ source_code: null }).in("id", drop);
}

export async function loadTopContestantCode(): Promise<AdminContestant[]> {
  const startsAt = Date.parse(process.env.CODESTART_STARTS_AT ?? "");
  if (!Number.isFinite(startsAt)) return [];

  const supabase = supabaseAdmin();
  const problems = listProblems();
  const [{ data: contestants, error: contestantError }, { data: submissions, error: submissionError }] = await Promise.all([
    supabase.from("contestants").select("id, display_name"),
    supabase.from("submissions").select("contestant_id, problem_slug, verdict, created_at").neq("verdict", "pending"),
  ]);
  if (contestantError || submissionError) throw new Error("load");

  const ranked = rankContestants(
    (contestants ?? []).map((row) => ({ id: row.id, name: row.display_name })),
    (submissions ?? []).map((row) => ({
      contestantId: row.contestant_id,
      problemSlug: row.problem_slug,
      verdict: row.verdict,
      createdAt: row.created_at,
    })),
    startsAt,
    new Set(problems.filter((problem) => problem.bonus).map((problem) => problem.slug)),
  ).slice(0, TOP_VISIBLE);

  if (ranked.length === 0) return [];

  const { data: sources, error: sourceError } = await supabase
    .from("submissions")
    .select("contestant_id, problem_slug, verdict, created_at, source_code")
    .in("contestant_id", ranked.map((row) => row.id))
    .not("source_code", "is", null);
  if (sourceError) throw new Error("load");

  const byContestant = new Map<string, StoredSubmission[]>();
  for (const row of sources ?? []) {
    const list = byContestant.get(row.contestant_id) ?? [];
    list.push({
      id: row.contestant_id + row.problem_slug + row.created_at,
      problemSlug: row.problem_slug,
      verdict: row.verdict,
      createdAt: row.created_at,
      sourceCode: row.source_code,
    });
    byContestant.set(row.contestant_id, list);
  }

  return ranked.map((row) => ({
    rank: row.rank,
    name: row.name,
    solved: row.solved,
    penalty: row.penalty,
    bonus: row.bonus,
    problems: problems.map((problem) => {
      const attempts = (byContestant.get(row.id) ?? []).filter((attempt) => attempt.problemSlug === problem.slug && attempt.sourceCode);
      attempts.sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt));
      const chosen = attempts.find((attempt) => attempt.verdict === "accepted") ?? attempts.at(-1) ?? null;
      return {
        slug: problem.slug,
        title: problem.title,
        bonus: problem.bonus,
        verdict: chosen?.verdict ?? null,
        source: chosen?.sourceCode ?? null,
      };
    }),
  }));
}
