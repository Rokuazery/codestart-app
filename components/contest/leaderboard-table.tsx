"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleInfo } from "@fortawesome/free-solid-svg-icons";

type Row = {
  rank: number;
  name: string;
  solved: number;
  penalty: number;
  bonus: number;
};

export function LeaderboardTable() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/leaderboard");
        const data = (await response.json()) as { rows?: Row[]; error?: string };
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "Could not load the leaderboard.");
          return;
        }
        setError("");
        setRows(data.rows ?? []);
      } catch {
        if (!cancelled) setError("Could not load the leaderboard.");
      }
    }

    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl p-4">
      <h1 className="mb-3 text-xl font-semibold">Leaderboard</h1>
      <div className="mb-3 h-px w-full bg-base-300" />
      {error ? <p className="text-sm">{error}</p> : null}
      <table className="table rounded-box border border-base-300">
        <thead>
          <tr className="bg-base-200 odd:bg-base-100 even:bg-base-200">
            <th className="border-r border-base-300">Rank</th>
            <th className="border-r border-base-300">Name</th>
            <th className="border-r border-base-300">Solved</th>
            <th className="border-r border-base-300">
              <span
                className="tooltip tooltip-top cursor-help"
                data-tip="Minutes from the contest start until the first accept, plus 10 for each wrong submit before it. Bonus problems are not included. A lower number ranks higher."
              >
                Penalty
                <FontAwesomeIcon icon={faCircleInfo} className="ml-1 text-xs opacity-70" />
              </span>
            </th>
            <th className="border-r border-base-300">Bonus</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.rank + row.name} className=" even:bg-base-100 odd:bg-base-200">
              <td>#{row.rank}</td>
              <td>{row.name}</td>
              <td>{row.solved}</td>
              <td>{row.penalty}</td>
              <td>{row.bonus}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
