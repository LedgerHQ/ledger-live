import { OverlappingEditsError } from "./errors.ts";

export type Edit = {
  readonly start: number;
  readonly end: number;
  readonly text: string;
};

export function applyEdits(source: string, edits: readonly Edit[]): string {
  const ordered = [...edits].sort((a, b) => a.start - b.start || a.end - b.end);
  let result = "";
  let cursor = 0;
  for (const edit of ordered) {
    if (edit.start < cursor) {
      throw new OverlappingEditsError(edit.start);
    }
    result += source.slice(cursor, edit.start) + edit.text;
    cursor = edit.end;
  }
  return result + source.slice(cursor);
}
