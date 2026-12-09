import { ClearDatabase } from "@/components/contest/clear-database";
import type { AdminContestant } from "@/lib/contest/admin-board";

export function AdminStandings({ rows }: { rows: AdminContestant[] }) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Top 5</h1>
        <ClearDatabase />
      </div>
      <div className="h-px w-full bg-base-300" />
      {rows.length === 0 ? <p className="text-sm">No contestants yet.</p> : null}
      {rows.map((row) => (
        <section key={row.rank + row.name} className="flex flex-col gap-3 rounded-box border border-base-300 bg-base-200 p-4">
          <header className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">
              #{row.rank} {row.name}
            </h2>
            <p className="text-sm">
              Solved {row.solved} · Penalty {row.penalty} · Bonus {row.bonus}
            </p>
          </header>
          {row.problems.map((problem) => (
            <article key={problem.slug} className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">
                {problem.title}
                {problem.bonus ? " - Bonus" : ""}
                {problem.verdict ? ` · ${problem.verdict}` : ""}
              </h3>
              {problem.source ? (
                <pre className="overflow-x-auto whitespace-pre rounded-box border border-base-300 bg-base-100 p-3 font-mono text-sm">{problem.source}</pre>
              ) : (
                <p className="text-sm">No code stored.</p>
              )}
            </article>
          ))}
        </section>
      ))}
    </main>
  );
}
