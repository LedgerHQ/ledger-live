import type { LogEntry } from "./logEntry";

export type LogColumn = Exclude<keyof LogEntry, "raw">;
export type LogFilters = Readonly<Partial<Record<LogColumn, string>>>;

const LOG_COLUMNS = ["index", "time", "process", "type", "message"] as const satisfies LogColumn[];

const contains = (value: string | number, query: string) =>
  String(value).toLowerCase().includes(query.toLowerCase());

/** Keeps the logs that match the filter of every column. */
export function filterLogs(entries: readonly LogEntry[], filters: LogFilters): LogEntry[] {
  const active = LOG_COLUMNS.filter(column => filters[column]);
  return entries.filter(entry =>
    active.every(column => contains(entry[column], filters[column] ?? "")),
  );
}

/** Keeps the logs whose type or message contains the query. */
export function searchLogs(entries: readonly LogEntry[], query: string): LogEntry[] {
  return entries.filter(({ type, message }) => contains(type, query) || contains(message, query));
}
