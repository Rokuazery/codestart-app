"use client";

import Editor from "@monaco-editor/react";
import { useEffect, useRef, useState } from "react";
import type { Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import { C_EDITOR_THEMES, registerCHighlighting } from "@/components/contest/c-highlight";
import { registerCSuggestions } from "@/components/contest/c-suggestions";

export function CEditor({
  value,
  onChange,
  onSave,
}: {
  value: string;
  onChange: (value: string) => void;
  onSave?: (value: string) => void;
}) {
  const [theme, setTheme] = useState<(typeof C_EDITOR_THEMES)[keyof typeof C_EDITOR_THEMES]>(C_EDITOR_THEMES.light);
  const saveRef = useRef(onSave);
  saveRef.current = onSave;

  function mount(instance: editor.IStandaloneCodeEditor, monaco: Monaco) {
    instance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      saveRef.current?.(instance.getValue());
    });
  }

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const chosen = document.documentElement.getAttribute("data-theme");
      const dark = chosen === "dark" || (chosen !== "light" && media.matches);
      setTheme(dark ? C_EDITOR_THEMES.dark : C_EDITOR_THEMES.light);
    };
    apply();
    media.addEventListener("change", apply);
    const observer = new MutationObserver(apply);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      media.removeEventListener("change", apply);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="h-full min-h-48 overflow-hidden rounded-box border border-base-300">
      <Editor
        height="100%"
        language="c"
        theme={theme}
        value={value}
        onChange={(next) => onChange(next ?? "")}
        loading={<div className="h-full bg-base-200" />}
        beforeMount={(monaco) => {
          registerCHighlighting(monaco);
          registerCSuggestions(monaco);
        }}
        onMount={mount}
        options={{
          wordWrap: "on",
          fontSize: 16,
          fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          wordBasedSuggestions: "currentDocument",
          quickSuggestions: true,
          suggestOnTriggerCharacters: true,
        }}
      />
    </div>
  );
}
