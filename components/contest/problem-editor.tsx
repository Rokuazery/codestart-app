"use client";

import { useEffect, useState } from "react";
import { CEditor } from "@/components/contest/c-editor";
import { readDraft, writeDraft } from "@/components/contest/draft-storage";
import { SubmitModal } from "@/components/contest/submit-modal";
import { faPlay } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

const STARTER = `#include <stdio.h>

int main(void) {
    return 0;
}
`;

const VERDICT_LABEL: Record<string, string> = {
  accepted: "Accepted",
  wrong_answer: "Wrong answer",
  compilation_error: "Compilation error",
  time_limit: "Time limit exceeded",
  runtime_error: "Runtime error",
};

export function ProblemEditor({
  slug,
  sampleInput,
  used,
}: {
  slug: string;
  sampleInput: string;
  used: number;
}) {
  const [source, setSource] = useState(STARTER);
  const [stdin, setStdin] = useState(sampleInput);
  const [output, setOutput] = useState("");
  const [usedCount, setUsedCount] = useState(used);
  const [remainingRuns, setRemainingRuns] = useState<number | null>(null);
  const [pending, setPending] = useState<"run" | "submit" | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const draft = readDraft(slug);
    if (draft !== null) setSource(draft);
  }, [slug]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      if (event.target instanceof Node && event.target.parentElement?.closest(".monaco-editor")) return;
      setSaved(writeDraft(slug, source));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slug, source]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/execute")
      .then((response) => response.json())
      .then((data: { remaining?: number }) => {
        if (!cancelled && typeof data.remaining === "number") setRemainingRuns(data.remaining);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function run() {
    setPending("run");
    setOutput("Compiling and running...");
    try {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceCode: source, stdin }),
      });
      const data = (await response.json()) as { output?: string; error?: string; remaining?: number };
      if (typeof data.remaining === "number") setRemainingRuns(data.remaining);
      setOutput(data.error || data.output || "Execution failed.");
    } catch {
      setOutput("Execution failed.");
    } finally {
      setPending(null);
    }
  }

  function missingFields(): string[] {
    const missing: string[] = [];
    if (source.trim().length === 0) missing.push("main.c");
    if (stdin.trim().length === 0) missing.push("Input");
    return missing;
  }

  function askSubmit() {
    if (usedCount >= 5 || pending !== null) return;
    setConfirming(true);
  }

  async function submit() {
    if (usedCount >= 5 || missingFields().length > 0) return;
    setPending("submit");
    setOutput("Submitting...");
    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceCode: source, slug }),
      });
      const data = (await response.json()) as {
        verdict?: string;
        compileOutput?: string | null;
        error?: string;
        used?: number;
      };
      if (typeof data.used === "number") setUsedCount(data.used);
      if (!response.ok) {
        setOutput(data.error || "Submission failed.");
        return;
      }
      if (data.verdict === "accepted") {
        window.dispatchEvent(new CustomEvent("codestart-accepted", { detail: slug }));
      }
      const label = (data.verdict && VERDICT_LABEL[data.verdict]) || "Finished";
      setOutput(data.verdict === "compilation_error" && data.compileOutput ? `${label}\n${data.compileOutput}` : label);
    } catch {
      setOutput("Submission failed.");
    } finally {
      setPending(null);
      setConfirming(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3">
      <div className="flex min-h-0 flex-1 flex-col gap-1 rounded-md bg-base-300 p-2 text-sm">
           <div className="flex flex-wrap items-center gap-3">
              <button className="btn btn-primary" type="button" onClick={() => void run()} disabled={pending !== null || remainingRuns === 0}>
                  <FontAwesomeIcon icon={faPlay} />
                {pending === "run" ? "Menjalankan..." : remainingRuns === null ? "Jalankan" : `Jalankan (${remainingRuns} tersisa)`}
              </button>
              <button className="btn" type="button" onClick={askSubmit} disabled={pending !== null || usedCount >= 5}>
                Kirim
              </button>
              <span className="text-sm ml-auto">
                percobaan tersisa: {usedCount} / 5
              </span>
            </div>
            <div className="my-2 h-px w-full bg-gray-700" />
        <div className="badge">main.c {saved ? " - tersimpan" : ""}</div>
        <div className="min-h-0 flex-1">
        <CEditor
          value={source}
          onChange={(next) => {
            setSource(next);
            setSaved(false);
          }}
          onSave={(next) => {
            setSource(next);
            setSaved(writeDraft(slug, next));
          }}
        />
        </div>
      </div>
      <div className="grid h-56 shrink-0 grid-cols-6 overflow-hidden rounded-md border border-base-300 bg-base-300">
        <label className="flex min-h-0 flex-col col-span-2 border-r border-gray-600">
          <span className="bg-base-200 px-3 py-1.5 text-sm font-semibold">Input</span>
          <textarea
            className="min-h-0 w-full flex-1 resize-none bg-transparent p-3 font-mono text-sm outline-none"
            spellCheck={false}
            value={stdin}
            onChange={(event) => setStdin(event.target.value)}
          />
        </label>
        <div className="flex min-h-0 col-span-4 flex-col">
          <span className="bg-base-200 px-3 py-1.5 text-sm font-semibold">Output</span>
          <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap p-3 font-mono text-sm">{output}</pre>
        </div>
      </div>

   
      <SubmitModal
        open={confirming}
        missing={missingFields()}
        pending={pending === "submit"}
        onCancel={() => {
          if (pending === "submit") return;
          setConfirming(false);
        }}
        onConfirm={() => void submit()}
      />
    </div>
  );
}
