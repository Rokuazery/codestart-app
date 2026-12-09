"use client";

import Editor from "@monaco-editor/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlay } from "@fortawesome/free-solid-svg-icons/faPlay";
import { useEffect, useState } from "react";
import type { ExecutionResult } from "@/lib/judge0/types";

const DEFAULT_CODE = `#include <stdio.h>

int main() {
    char name[50];
    if (scanf("%49s", name) == 1) {
        printf("Hello, %s!\\n", name);
    } else {
        printf("Hello, World!\\n");
    }
    return 0;
}`;

function formatResult(result: ExecutionResult): string {
  if (result.status.id === 1 || result.status.id === 2) {
    return `${result.status.description}. The program is still in the queue.`;
  }

  if (result.status.id === 6) {
    return `Compilation error\n${result.compileOutput || result.message || "No compiler output."}`;
  }

  const chunks: string[] = [];
  if (result.stdout) chunks.push(result.stdout);
  if (result.stderr) chunks.push(result.stderr);
  if (result.status.id !== 3 && result.compileOutput) chunks.push(result.compileOutput);
  if (result.status.id !== 3 && result.message) chunks.push(result.message);
  if (chunks.length === 0) chunks.push("Program finished with no output.");

  const stats = [
    result.status.description,
    result.time ? `${result.time}s` : null,
    result.memory != null ? `${result.memory} KB` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return `${chunks.join("\n").trimEnd()}\n\n${stats}`;
}

export function CodeRunner() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [stdin, setStdin] = useState("Developer");
  const [output, setOutput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/execute")
      .then((response) => response.json())
      .then((data: { remaining?: number }) => {
        if (!cancelled && typeof data.remaining === "number") setRemaining(data.remaining);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const runCode = async () => {
    if (remaining === 0) return;
    setIsLoading(true);
    setOutput("Compiling and running...");

    try {
      const response = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceCode: code, stdin }),
      });

      const data = (await response.json()) as ExecutionResult & { error?: string; remaining?: number };
      if (typeof data.remaining === "number") setRemaining(data.remaining);
      if (!response.ok) {
        setOutput(data.error || "Execution failed.");
        return;
      }

      setOutput(formatResult(data));
    } catch {
      setOutput("Execution failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">C runner</h1>
        <button className="btn btn-primary" type="button" onClick={runCode} disabled={isLoading || remaining === 0}>
          <FontAwesomeIcon icon={faPlay} />
          {isLoading ? "Menjalankan..." : remaining === null ? "Jalankan" : `Run (${remaining} tersisa)`}
        </button>
      </div>

      <div className="h-[min(60vh,640px)] overflow-hidden rounded-box border border-base-300">
        <Editor
          height="100%"
          
          language="c"
          theme="vs-dark"
          value={code}
          onChange={(value) => setCode(value ?? "")}
          options={{
            fontSize: 18,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
          }}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <fieldset className="fieldset">
          <legend className="fieldset-legend">Input</legend>
          <textarea
            className="textarea w-full font-mono"
            rows={6}
            spellCheck={false}
            value={stdin}
            onChange={(event) => setStdin(event.target.value)}
          />
        </fieldset>
        <fieldset className="fieldset">
          <legend className="fieldset-legend">Output</legend>
          <textarea className="textarea w-full font-mono" rows={6} readOnly value={output} />
        </fieldset>
      </div>
    </div>
  );
}
