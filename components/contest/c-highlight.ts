import type { Monaco } from "@monaco-editor/react";
import type { languages } from "monaco-editor";
import { language as cppLanguage } from "monaco-editor/languages/definitions/cpp/cpp.js";
import { FUNCTIONS } from "@/components/contest/c-suggestions";

const IDENTIFIER = String.raw`[a-zA-Z_]\w*`;
const REGISTERED = Symbol.for("codestart.cHighlight");

export const C_EDITOR_THEMES = {
  light: "codestart-light",
  dark: "codestart-dark",
} as const;

const FUNCTION_COLOR = {
  light: "795E26",
  dark: "DCDCAA",
} as const;

function highlightedFunctions(): string[] {
  return [...new Set(["printf", "scanf", ...FUNCTIONS])];
}

function withFunctionTokens(source: languages.IMonarchLanguage): languages.IMonarchLanguage {
  const language = structuredClone(source);
  const root = language.tokenizer.root;
  let identifierIndex = -1;

  for (let index = 0; index < root.length; index += 1) {
    const rule = root[index];
    if (!Array.isArray(rule) || !(rule[0] instanceof RegExp) || rule[0].source !== IDENTIFIER) continue;
    const action = rule[1];
    const keyword =
      action && typeof action === "object" && "cases" in action
        ? (action.cases as Record<string, unknown>)["@keywords"]
        : { token: "keyword.$0" };
    root[index] = [
      rule[0],
      {
        cases: {
          "@keywords": keyword,
          "@functions": "predefined",
          "@default": "identifier",
        },
      },
    ];
    identifierIndex = index;
    break;
  }

  const call: languages.IMonarchLanguageRule = [
    /[a-zA-Z_]\w*(?=\s*\()/,
    {
      cases: {
        "@keywords": { token: "keyword.$0" },
        "@default": "predefined",
      },
    },
  ];
  root.splice(identifierIndex >= 0 ? identifierIndex : 1, 0, call);
  language.functions = highlightedFunctions();
  return language;
}

export function registerCHighlighting(monaco: Monaco) {
  const host = globalThis as typeof globalThis & { [REGISTERED]?: { dispose(): void } };
  host[REGISTERED]?.dispose();
  host[REGISTERED] = monaco.languages.setMonarchTokensProvider("c", withFunctionTokens(cppLanguage));

  monaco.editor.defineTheme(C_EDITOR_THEMES.light, {
    base: "vs",
    inherit: true,
    rules: [{ token: "predefined", foreground: FUNCTION_COLOR.light }],
    colors: {},
  });
  monaco.editor.defineTheme(C_EDITOR_THEMES.dark, {
    base: "vs-dark",
    inherit: true,
    rules: [{ token: "predefined", foreground: FUNCTION_COLOR.dark }],
    colors: {},
  });
}
