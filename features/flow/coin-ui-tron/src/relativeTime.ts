/** "in 3 hours" style label of a date relative to now, in English as the legacy Tron view. */
export function relativeTime(target: Date, now: Date = new Date()): string {
  const seconds = Math.round((target.getTime() - now.getTime()) / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);
  const months = Math.round(days / 30);
  const years = Math.round(months / 12);

  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (years) return formatter.format(years, "year");
  if (months) return formatter.format(months, "month");
  if (days) return formatter.format(days, "day");
  if (hours) return formatter.format(hours, "hour");
  if (minutes) return formatter.format(minutes, "minute");
  return formatter.format(seconds, "second");
}
