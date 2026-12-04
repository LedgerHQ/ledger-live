import type { useTranslation } from "@shared/i18n";

const SECONDS_PER_STEP = 60;
const HOURS_PER_DAY = 24;
const TIME_UNITS = ["seconds", "minutes", "hours", "days"] as const;

type Translate = ReturnType<typeof useTranslation>["t"];

/** "3 days ago" or "in 2 hours" label of a timestamp relative to now. */
export const formatDateFromNow = (t: Translate, date: number, now = Date.now()) => {
  const diff = Math.abs((date - now) / 1000);
  let unitIndex = Math.floor(Math.log(diff) / Math.log(SECONDS_PER_STEP));
  let time = Number.parseFloat((diff / SECONDS_PER_STEP ** Math.min(2, unitIndex)).toFixed(0));

  if (unitIndex > 1 && time >= HOURS_PER_DAY) {
    unitIndex = 3;
    time = Number.parseFloat((time / HOURS_PER_DAY).toFixed(0));
  }

  return t(`common.${date < now ? "timeAgo" : "fromNow"}.${TIME_UNITS[unitIndex]}`, {
    count: time,
    time,
  });
};
