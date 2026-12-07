const PREFIX = "codestart-draft:";

export function readDraft(slug: string): string | null {
  try {
    return localStorage.getItem(PREFIX + slug);
  } catch {
    return null;
  }
}

export function writeDraft(slug: string, source: string): boolean {
  try {
    localStorage.setItem(PREFIX + slug, source);
    return true;
  } catch {
    return false;
  }
}
