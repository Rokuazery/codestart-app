import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { DifficultyBadge } from "@/components/contest/difficulty-badge";
import { ProblemEditor } from "@/components/contest/problem-editor";
import { SampleCase } from "@/components/contest/sample-case";
import { SolvedBadge } from "@/components/contest/solved-badge";
import { StatementView } from "@/components/contest/statement-view";
import { openSession } from "@/lib/contest/live-session";
import { readProblem } from "@/lib/problems/load";
import { supabaseAdmin } from "@/lib/supabase/admin";

export default function ProblemPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<main className="p-4 text-sm">Loading</main>}>
      <ProblemBody params={params} />
    </Suspense>
  );
}

async function ProblemBody({ params }: { params: Promise<{ slug: string }> }) {

  const session = await openSession();
  if (!session) redirect("/");

  const { slug } = await params;
  let problem;
  try {
    problem = readProblem(slug);
  } catch {
    notFound();
  }

  let used = 0;
  let solved = false;
  try {
    const supabase = supabaseAdmin();
    const { data } = await supabase
      .from("submissions")
      .select("verdict")
      .eq("contestant_id", session.id)
      .eq("problem_slug", slug);
    const rows = data ?? [];
    used = rows.length;
    solved = rows.some((row) => row.verdict === "accepted");
  } catch {
    used = 0;
    solved = false;
  }

  return (
    <main className="mx-auto flex min-h-0 w-full flex-1 gap-4 overflow-hidden p-3">
      <div className="min-h-0 flex-1 overflow-y-auto rounded-md bg-base-300 px-3 pb-3">
            <div className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-base-300 py-1">
              <div className="breadcrumbs text-sm">
                <ul>
                  <li><a href="/problems">Problems</a></li>
                  <li className="flex items-center gap-2">
                    <a>{problem.title}</a>
                    <DifficultyBadge difficulty={problem.difficulty} />
                  </li>
                </ul>
              </div>
              <SolvedBadge solved={solved} slug={problem.slug} />
            </div>
            <StatementView statement={problem.statement} />
           <div className="my-2 h-px w-full bg-gray-700" />
              {problem.samples.map((sample) => (
                <SampleCase key={sample.name} input={sample.input} output={sample.output} />
              ))}
      </div>
        <div className="flex min-h-0 w-1/2 flex-col">

          <ProblemEditor slug={problem.slug} sampleInput={problem.samples[0]?.input ?? ""} used={used} />

        </div>

    </main>
  );
}
