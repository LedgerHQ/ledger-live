import type { TxEndpointPage } from "../network";
import type { TrongridTxInfo } from "../types";

export type Order = "asc" | "desc";

/**
 * Marks a cursor after which only the internal-transactions endpoint has records left. Under a
 * plain cursor, empty native and TRC20 pages are a TronGrid glitch and throw `TronEmptyPage`, so the
 * page is retried rather than skipped; under this one they are expected (e.g. SELFDESTRUCT payouts).
 * `listOperations` is stateless: the cursor is the only thing carried from one page to the next.
 */
const ONLY_INTERNAL_REMAINS_SUFFIX = "-internal";

/** Where a page starts, and whether only the internal-transactions endpoint has records left. */
export type Cursor = { timestamp: number; onlyInternalRemains: boolean };

export function parseCursor(cursor: string | undefined): Cursor | null {
  if (!cursor) return null;
  const onlyInternalRemains = cursor.endsWith(ONLY_INTERNAL_REMAINS_SUFFIX);
  const digits = onlyInternalRemains
    ? cursor.slice(0, -ONLY_INTERNAL_REMAINS_SUFFIX.length)
    : cursor;
  const timestamp = Number(digits);
  if (!/^\d+$/.test(digits) || !Number.isSafeInteger(timestamp)) {
    throw new Error(`Invalid cursor format: ${cursor}`);
  }
  return { timestamp, onlyInternalRemains };
}

export function formatCursor({ timestamp, onlyInternalRemains }: Cursor): string {
  return onlyInternalRemains ? `${timestamp}${ONLY_INTERNAL_REMAINS_SUFFIX}` : String(timestamp);
}

export function walksBefore(order: Order, a: number, b: number): boolean {
  return order === "asc" ? a < b : a > b;
}

export function stepPast(order: Order, timestamp: number): number {
  return order === "asc" ? timestamp + 1 : timestamp - 1;
}

export function compareTxsByTimestamp(
  order: Order,
): (a: TrongridTxInfo, b: TrongridTxInfo) => number {
  return (a, b) => {
    const diff = a.date.getTime() - b.date.getTime();
    return order === "asc" ? diff : -diff;
  };
}

export function pageBoundary(order: Order, pages: TxEndpointPage[]): number | undefined {
  const lastTimestampsOfUnfinishedEndpoints = pages
    .filter(page => page.next !== undefined && page.rawTimestamps.length > 0)
    .map(page =>
      page.rawTimestamps.reduce(
        (last, ts) => (walksBefore(order, last, ts) ? ts : last),
        page.rawTimestamps[0],
      ),
    );
  if (lastTimestampsOfUnfinishedEndpoints.length === 0) return undefined;
  return lastTimestampsOfUnfinishedEndpoints.reduce(
    (boundary, ts) => (walksBefore(order, ts, boundary) ? ts : boundary),
    lastTimestampsOfUnfinishedEndpoints[0],
  );
}
