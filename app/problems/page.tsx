import { Suspense } from "react";
import { redirect } from "next/navigation";
import { openSession } from "@/lib/contest/live-session";
import { DifficultyBadge } from "@/components/contest/difficulty-badge";
import { SolvedBadge } from "@/components/contest/solved-badge";
import { listProblems } from "@/lib/problems/load";
import { supabaseAdmin } from "@/lib/supabase/admin";

export default function ProblemsPage() {
  return (
    <Suspense fallback={<main className="p-4 text-sm">Loading</main>}>
      <ProblemsList />
    </Suspense>
  );
}

async function ProblemsList() {
  const session = await openSession();
  if (!session) redirect("/");

  const problems = listProblems();
  let solved = new Set<string>();
  try {
    const supabase = supabaseAdmin();
    const { data } = await supabase
      .from("submissions")
      .select("problem_slug")
      .eq("contestant_id", session.id)
      .eq("verdict", "accepted");
    solved = new Set((data ?? []).map((row) => row.problem_slug));
  } catch {
    solved = new Set();
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-4">
      <h1 className="text-xl font-semibold">Problems</h1>
      <div className="h-px w-full bg-base-300" />
      <ul className="flex flex-col gap-2">
        {problems.map((problem) => (
          <li key={problem.slug} className="text-sm hover:text-primary cursor-pointer">
           <div className="flex items-center justify-between p-2 rounded-md border border-base-200 bg-base-200">
           <a href={`/problems/${problem.slug}`} className="flex items-center gap-2">
              {problem.title}
              {problem.bonus ? " - Bonus" : ""}
              <DifficultyBadge difficulty={problem.difficulty} />
            </a>
            <SolvedBadge solved={solved.has(problem.slug)} slug={problem.slug} />
           </div>
            
          </li>
        ))}
      </ul>
    </main>
  );
}
