import fs from "fs";
import path from "path";

export type Sample = {
  name: string;
  input: string;
  output: string;
};

export type Difficulty = "easy" | "medium" | "hard";

export type Problem = {
  slug: string;
  title: string;
  statement: string;
  bonus: boolean;
  difficulty: Difficulty | null;
  samples: Sample[];
};

function readDifficulty(directory: string): Difficulty | null {
  const file = path.join(directory, "difficulty");
  if (!fs.existsSync(file)) return null;
  const value = fs.readFileSync(file, "utf8").trim().toLowerCase();
  if (value === "easy" || value === "medium" || value === "hard") return value;
  return null;
}

const QUESTIONS_DIR = path.join(process.cwd(), "questions");

function assertSlug(slug: string): void {
  if (!/^[a-z0-9-]+$/.test(slug)) {
    throw new Error("Unknown problem");
  }
}

function readPairs(directory: string): Sample[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory)
    .filter((name) => name.endsWith(".in"))
    .sort()
    .map((name) => {
      const base = name.slice(0, -3);
      return {
        name: base,
        input: fs.readFileSync(path.join(directory, name), "utf8"),
        output: fs.readFileSync(path.join(directory, `${base}.out`), "utf8"),
      };
    });
}

const DIFFICULTY_RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

export function listProblems(): Problem[] {
  if (!fs.existsSync(QUESTIONS_DIR)) return [];
  return fs
    .readdirSync(QUESTIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => readProblem(entry.name))
    .sort(
      (left, right) =>
        (left.difficulty ? DIFFICULTY_RANK[left.difficulty] : 3) - (right.difficulty ? DIFFICULTY_RANK[right.difficulty] : 3) ||
        left.title.localeCompare(right.title),
    );
}

export function readProblem(slug: string): Problem {
  assertSlug(slug);
  const directory = path.join(QUESTIONS_DIR, slug);
  const statement = fs.readFileSync(path.join(directory, "statement.md"), "utf8");
  const title = statement.split("\n").find((line) => line.trim())?.trim() ?? slug;
  return {
    slug,
    title,
    statement,
    bonus: fs.existsSync(path.join(directory, "bonus")),
    difficulty: readDifficulty(directory),
    samples: readPairs(path.join(directory, "samples")),
  };
}

export function readHiddenTests(slug: string): Sample[] {
  assertSlug(slug);
  return readPairs(path.join(QUESTIONS_DIR, slug, "hidden"));
}
