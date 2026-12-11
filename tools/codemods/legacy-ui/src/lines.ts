import * as ts from "typescript/ast";

export type Range = { readonly start: number; readonly end: number };

export function skipSpacesBefore(text: string, position: number): number {
  return position - /[ \t]*$/.exec(text.slice(0, position))![0].length;
}

export function wholeLineRange(text: string, start: number, end: number): Range | undefined {
  const lineStart = skipSpacesBefore(text, start);
  if (lineStart > 0 && text[lineStart - 1] !== "\n") return undefined;
  const lineBreak = /^[ \t]*\r?\n/.exec(text.slice(end));
  return lineBreak ? { start: lineStart, end: end + lineBreak[0].length } : undefined;
}

export function endOfLineComments(text: string, position: number): number {
  const comments = ts.getTrailingCommentRanges(text, position) ?? [];
  const last = comments.at(-1);
  return last && /^[ \t]*(\r?\n|$)/.test(text.slice(last.end)) ? last.end : position;
}
