import type { Monaco } from "@monaco-editor/react";
import type { editor, Position } from "monaco-editor";

const KEYWORDS = [
  "auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum",
  "extern", "float", "for", "goto", "if", "int", "long", "register", "return", "short", "signed",
  "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while",
];

export const FUNCTIONS = [
  "sprintf", "sscanf", "fprintf", "fscanf", "puts", "fgets", "getchar", "putchar",
  "strlen", "strcmp", "strncmp", "strcpy", "strncpy", "strcat", "strncat", "strchr", "strstr",
  "memcpy", "memset", "memcmp", "malloc", "calloc", "realloc", "free", "atoi", "atof", "abs",
  "qsort", "pow", "sqrt", "floor", "ceil", "isdigit", "isalpha", "isspace", "toupper", "tolower",
  "fopen", "fclose", "fread", "fwrite",
];

const SNIPPETS: { label: string; insertText: string; detail: string }[] = [
  { label: "include", insertText: "#include <${1:stdio.h}>", detail: "header" },
  { label: "main", insertText: "int main(void) {\n\t${1}\n\treturn 0;\n}", detail: "function" },
  { label: "for", insertText: "for (${1:int i = 0}; ${2:i < n}; ${3:i++}) {\n\t${4}\n}", detail: "loop" },
  { label: "while", insertText: "while (${1:condition}) {\n\t${2}\n}", detail: "loop" },
  { label: "if", insertText: "if (${1:condition}) {\n\t${2}\n}", detail: "branch" },
  { label: "printf", insertText: 'printf("${1:%d}\\n", ${2:value});', detail: "stdio.h" },
  { label: "scanf", insertText: 'scanf("${1:%d}", &${2:value});', detail: "stdio.h" },
];

const REGISTERED = Symbol.for("codestart.cSuggestions");

export function registerCSuggestions(monaco: Monaco) {
  const host = globalThis as typeof globalThis & { [REGISTERED]?: { dispose(): void } };
  host[REGISTERED]?.dispose();

  host[REGISTERED] = monaco.languages.registerCompletionItemProvider("c", {
    triggerCharacters: [".", "#", "<"],
    provideCompletionItems(model: editor.ITextModel, position: Position) {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const keyword = monaco.languages.CompletionItemKind.Keyword;
      const fn = monaco.languages.CompletionItemKind.Function;
      const snippet = monaco.languages.CompletionItemKind.Snippet;
      const asSnippet = monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet;

      return {
        suggestions: [
          ...KEYWORDS.map((label) => ({ label, kind: keyword, insertText: label, range })),
          ...FUNCTIONS.map((label) => ({ label, kind: fn, insertText: `${label}($0)`, insertTextRules: asSnippet, range })),
          ...SNIPPETS.map((item) => ({
            label: item.label,
            kind: snippet,
            insertText: item.insertText,
            insertTextRules: asSnippet,
            detail: item.detail,
            range,
          })),
        ],
      };
    },
  });
}
