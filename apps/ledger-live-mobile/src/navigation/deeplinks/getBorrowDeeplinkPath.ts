import { createBorrowEntryOpenId, getBorrowDeeplinkEntry } from "@features/platform-borrow";

export function getBorrowDeeplinkPath(query: Readonly<Record<string, string>>): string {
  const entry = getBorrowDeeplinkEntry(query);
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...entry, openId: createBorrowEntryOpenId(entry) })) {
    if (value !== undefined) search.set(key, value);
  }
  return `borrow?${search.toString()}`;
}
