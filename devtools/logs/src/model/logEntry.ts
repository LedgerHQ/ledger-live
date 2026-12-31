export type LogRecord = Readonly<Record<string, unknown>>;

/** One log of any app: Desktop writes `timestamp`, `level` and `pname`, Mobile writes `date`. */
export type LogEntry = Readonly<{
  index: number;
  type: string;
  process: string;
  time: string;
  message: string;
  raw: LogRecord;
}>;

export function isRecord(value: unknown): value is LogRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function toText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === undefined || value === null) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  return typeof value === "bigint" ? value.toString() : formatData(value);
}

export function toLogEntry(raw: LogRecord, index: number): LogEntry {
  return {
    index,
    type: toText(raw.type),
    process: toText(raw.pname),
    time: toText(raw.timestamp ?? raw.date),
    message: toText(raw.message),
    raw,
  };
}

const HEADLINE_KEYS = new Set([
  "type",
  "level",
  "pname",
  "message",
  "timestamp",
  "date",
  "index",
  "logIndex",
  "id",
]);

/** What a log holds beyond its columns, or `undefined` when there is nothing more. */
export function extraDataOf({ raw }: LogEntry): LogRecord | undefined {
  const extra = Object.entries(raw).filter(([key]) => !HEADLINE_KEYS.has(key));
  return extra.length > 0 ? Object.fromEntries(extra) : undefined;
}

/** An Error hides its own fields from JSON and from the inspector. */
function describeError(error: Error): LogRecord {
  const { name, message, stack, cause } = error;
  return { ...error, name, message, stack, ...(cause === undefined ? {} : { cause }) };
}

/** Replaces the errors in a live value, down to `depth` levels, by objects that show their message. */
export function withReadableErrors(value: unknown, depth = 4): unknown {
  if (depth === 0 || typeof value !== "object" || value === null) return value;
  const readable = value instanceof Error ? describeError(value) : value;
  if (Array.isArray(readable)) return readable.map(item => withReadableErrors(item, depth - 1));
  if (Object.getPrototypeOf(readable) !== Object.prototype) return readable;
  try {
    return Object.fromEntries(
      Object.entries(readable).map(([key, item]) => [key, withReadableErrors(item, depth - 1)]),
    );
  } catch {
    return value;
  }
}

/** Indented JSON of a live value, which may hold what JSON cannot. */
export function formatData(data: unknown): string {
  return toJson(data) ?? "[Unreadable data]";
}

/** A file `parseLogs` reads back. Each log is written alone, so an unreadable one keeps only its columns. */
export function formatLogsFile(entries: readonly LogEntry[]): string {
  const logs = entries.map(
    ({ raw, type, time, message }) =>
      toJson(raw) ?? JSON.stringify({ type, timestamp: time, message }),
  );
  return `[${logs.join(",\n")}]`;
}

function toJson(data: unknown): string | undefined {
  const seen = new WeakSet<object>();
  const replacer = (_key: string, value: unknown) => {
    if (typeof value === "bigint") return value.toString();
    if (typeof value !== "object" || value === null) return value;
    if (seen.has(value)) return "[Already shown]";
    seen.add(value);
    return value instanceof Error ? describeError(value) : value;
  };
  try {
    return JSON.stringify(data, replacer, 2) ?? "";
  } catch {
    return undefined;
  }
}
