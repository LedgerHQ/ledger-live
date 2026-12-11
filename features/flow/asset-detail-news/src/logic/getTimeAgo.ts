const MINUTE_IN_MS = 60_000;
const HOUR_IN_MS = 60 * MINUTE_IN_MS;
const DAY_IN_MS = 24 * HOUR_IN_MS;

export type TimeAgoUnit = "minutes" | "hours" | "days";

export type TimeAgo = Readonly<{ unit: TimeAgoUnit; count: number }>;

/** The largest unit that fits the elapsed time, never below one minute. */
export function getTimeAgo(publishedAt: string, now: number): TimeAgo {
  const elapsed = Math.max(0, now - new Date(publishedAt).getTime());

  if (elapsed >= DAY_IN_MS) return { unit: "days", count: Math.floor(elapsed / DAY_IN_MS) };
  if (elapsed >= HOUR_IN_MS) return { unit: "hours", count: Math.floor(elapsed / HOUR_IN_MS) };
  return { unit: "minutes", count: Math.max(1, Math.floor(elapsed / MINUTE_IN_MS)) };
}
