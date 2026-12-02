import { getBorrowDeeplinkEntry } from "@features/platform-borrow";

export function getBorrowDeeplinkPath(
  query: Readonly<Record<string, string>>,
  openId: string = String(Date.now()),
): string {
  const search = new URLSearchParams({ openId });
  for (const [key, value] of Object.entries(getBorrowDeeplinkEntry(query))) {
    if (value !== undefined) search.set(key, value);
  }
  return `borrow?${search.toString()}`;
}
