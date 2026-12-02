import type { RedactedJson, Truncation } from "../redaction/types";
import { HEAD_ITEMS, MAX_ITEMS, TAIL_ITEMS } from "./limits";

export type ItemPlan = Readonly<{
  kept: readonly number[];
  omitted: readonly number[];
}>;

export type UserTurnSummary = Readonly<{
  exchanges: number;
  items: number;
  truncation: Truncation | null;
}>;

const indices = (from: number, to: number): number[] =>
  Array.from({ length: Math.max(0, to - from) }, (_, offset) => from + offset);

export function planItems(count: number): ItemPlan {
  if (count <= MAX_ITEMS) return { kept: indices(0, count), omitted: [] };
  const tailStart = count - TAIL_ITEMS;
  return {
    kept: [...indices(0, HEAD_ITEMS), ...indices(tailStart, count)],
    omitted: indices(HEAD_ITEMS, tailStart),
  };
}

export const serialiseSelection = (payload: RedactedJson): string =>
  JSON.stringify(payload, null, 1);

export function buildUserTurn(selection: string, summary: UserTurnSummary): string {
  const ask = `Explain the selected exchanges: ${summary.exchanges} exchanges in ${summary.items} items.`;
  const truncation = summary.truncation;
  const note = truncation
    ? ` ${truncation.omittedItems} items (${truncation.omittedExchanges} exchanges) between G${truncation.after} and G${truncation.before} were left out by the limit of ${MAX_ITEMS} items per request.`
    : "";
  return `<selection>\n${selection}\n</selection>\n${ask}${note}`;
}
