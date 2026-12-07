import type { Difficulty } from "@/lib/problems/load";

const LABEL: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

const STYLE: Record<Difficulty, string> = {
  easy: "badge-outline bg-base-200 badge-success",
  medium: "badge-outline bg-base-200 badge-warning",
  hard: "badge-outline bg-base-200 badge-error",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty | null }) {
  if (!difficulty) return null;
  return <span className={`badge text-xs ${STYLE[difficulty]}`}>{LABEL[difficulty]}</span>;
}
