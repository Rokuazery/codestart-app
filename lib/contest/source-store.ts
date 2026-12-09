export const STORED_SOURCE_LIMIT = 10;

export type StoredSubmission = {
  id: string;
  problemSlug: string;
  verdict: string;
  createdAt: string;
  sourceCode: string | null;
};

export function sourceIdsToKeep(rows: StoredSubmission[]): Set<string> {
  const stored = rows.filter((row) => row.sourceCode);
  const keep = new Set<string>();
  const byProblem = new Map<string, StoredSubmission[]>();
  for (const row of stored) {
    const list = byProblem.get(row.problemSlug) ?? [];
    list.push(row);
    byProblem.set(row.problemSlug, list);
  }

  const accepted = [...byProblem.values()].flatMap((attempts) => {
    const first = [...attempts].sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt)).find((row) => row.verdict === "accepted");
    return first ? [first] : [];
  });
  accepted.sort((left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt));
  for (const row of accepted) {
    if (keep.size >= STORED_SOURCE_LIMIT) break;
    keep.add(row.id);
  }

  const newest = [...stored].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
  for (const row of newest) {
    if (keep.size >= STORED_SOURCE_LIMIT) break;
    keep.add(row.id);
  }
  return keep;
}
