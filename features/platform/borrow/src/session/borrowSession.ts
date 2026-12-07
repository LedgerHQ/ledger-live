import { parseBorrowEntry } from "../entry/borrowEntry";
import { isRecord } from "../internals";
import type { BorrowEntry } from "../types";

let lastBorrowOpenId = 0;

export function createBorrowOpenId(): string {
  lastBorrowOpenId += 1;
  return String(lastBorrowOpenId);
}

/** A deposit entry restarts Borrow; an entry without deposit intent joins the open session. */
export function createBorrowEntryOpenId(entry: BorrowEntry): string | undefined {
  return entry.intent === "deposit" ? createBorrowOpenId() : undefined;
}

export type BorrowSession = Readonly<{
  openId: string | undefined;
  entry: BorrowEntry | undefined;
}>;

/** Only a new `openId` starts a session; otherwise `current` is returned unchanged. */
export function resolveBorrowSession(
  current: BorrowSession | undefined,
  navigationState: unknown,
): BorrowSession {
  const openId =
    isRecord(navigationState) && typeof navigationState.openId === "string"
      ? navigationState.openId
      : undefined;
  if (current && (openId === undefined || openId === current.openId)) return current;
  return { openId, entry: parseBorrowEntry(navigationState) };
}
