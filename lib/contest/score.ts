export type ScoreSubmission = {
  contestantId: string;
  problemSlug: string;
  verdict: string;
  createdAt: string;
};

export type BoardRow = {
  rank: number;
  id: string;
  name: string;
  solved: number;
  penalty: number;
  bonus: number;
};

const WRONG_VERDICTS = new Set(["wrong_answer", "compilation_error", "time_limit", "runtime_error"]);

export function rankContestants(
  contestants: { id: string; name: string }[],
  submissions: ScoreSubmission[],
  startsAt: number,
  bonusSlugs: ReadonlySet<string> = new Set(),
): BoardRow[] {
  const byContestant = new Map<string, ScoreSubmission[]>();
  for (const submission of submissions) {
    if (submission.verdict === "pending") continue;
    const list = byContestant.get(submission.contestantId) ?? [];
    list.push(submission);
    byContestant.set(submission.contestantId, list);
  }

  const scored = contestants.map((contestant) => {
    const own = byContestant.get(contestant.id) ?? [];
    const byProblem = new Map<string, ScoreSubmission[]>();
    for (const submission of own) {
      const list = byProblem.get(submission.problemSlug) ?? [];
      list.push(submission);
      byProblem.set(submission.problemSlug, list);
    }

    let solved = 0;
    let penalty = 0;
    let bonus = 0;
    for (const [slug, attempts] of byProblem) {
      attempts.sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt));
      const acceptedIndex = attempts.findIndex((attempt) => attempt.verdict === "accepted");
      if (acceptedIndex < 0) continue;
      if (bonusSlugs.has(slug)) {
        bonus += 1;
        continue;
      }
      solved += 1;
      const acceptedAt = Date.parse(attempts[acceptedIndex].createdAt);
      const minutes = Math.max(0, Math.floor((acceptedAt - startsAt) / 60000));
      const wrongBefore = attempts
        .slice(0, acceptedIndex)
        .filter((attempt) => WRONG_VERDICTS.has(attempt.verdict)).length;
      penalty += minutes + wrongBefore * 10;
    }

    return { id: contestant.id, name: contestant.name, solved, penalty, bonus };
  });

  scored.sort(
    (left, right) =>
      right.solved - left.solved ||
      left.penalty - right.penalty ||
      right.bonus - left.bonus ||
      left.name.localeCompare(right.name),
  );

  return scored.map((row, index) => ({ rank: index + 1, ...row }));
}
