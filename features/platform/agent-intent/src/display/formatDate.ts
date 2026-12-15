const SHORT_DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatShortDate(isoDate: string): string {
  return SHORT_DATE_FORMAT.format(new Date(isoDate));
}

const NUMERIC_DATE_FORMAT = new Intl.DateTimeFormat("en-GB");

export function formatNumericDate(isoDate: string): string {
  return NUMERIC_DATE_FORMAT.format(new Date(isoDate));
}
