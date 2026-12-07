"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "codestart-lang";

function splitLanguages(statement: string): { english: string; indonesia: string } {
  const body = statement.replace(/^[^\n]*\n+/, "");
  const marker = body.match(/^Bahasa Indonesia\s*$/m);
  if (!marker || marker.index === undefined) {
    return { english: body.replace(/^English\s*\n+/, "").trim(), indonesia: "" };
  }
  const english = body.slice(0, marker.index).replace(/^English\s*\n+/, "").trim();
  const indonesia = body.slice(marker.index + marker[0].length).trim();
  return { english, indonesia };
}

export function StatementView({ statement }: { statement: string }) {
  const { english, indonesia } = splitLanguages(statement);
  const [lang, setLang] = useState<"en" | "id">("en");

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === "id") setLang("id");
  }, []);

  function select(next: "en" | "id") {
    setLang(next);
    localStorage.setItem(STORAGE_KEY, next);
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" className="tabs tabs-box w-fit">
        <button
          role="tab"
          type="button"
          className={`tab ${lang === "en" ? "tab-active" : ""} text-sm`}
          aria-selected={lang === "en"}
          onClick={() => select("en")}
        >
          English
        </button>
        <button
          role="tab"
          type="button"
          className={`tab ${lang === "id" ? "tab-active" : ""} text-sm`}
          aria-selected={lang === "id"}
          onClick={() => select("id")}
        >
          Indonesia
        </button>
      </div>
      <pre className="whitespace-pre-wrap text-sm">{lang === "id" ? indonesia : english}</pre>
    </div>
  );
}
