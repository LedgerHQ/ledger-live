import { MAX_LOG_CHARS } from "./limits";

const HEADLINE_KEYS = ["type", "level", "pname", "timestamp", "date"];
const MAX_FIELD_CHARS = 200;
const MAX_TRUNCATED_MESSAGE_CHARS = 1_000;
const MAX_REDUCED_ITEMS = 200;
const MAX_REDUCED_KEYS = 50;

class LogTooLong extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function describeBytes(bytes: Uint8Array) {
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0"));
  return { hex: `0x${hex.join("")}`, readableHex: hex.join(" "), value: bytes.toString() };
}

function describeError(error: Error) {
  const { name, message, stack, cause } = error;
  return { ...error, name, message, stack, ...(cause === undefined ? {} : { cause }) };
}

type Reduce = (value: unknown) => unknown;

/** Shortens what makes a log long, such as the catalog of apps next to the installed ones. */
const reduceLongValue: Reduce = value => {
  if (typeof value === "string" && value.length > MAX_TRUNCATED_MESSAGE_CHARS) {
    return `${value.slice(0, MAX_TRUNCATED_MESSAGE_CHARS)}[Truncated]`;
  }
  if (value instanceof Uint8Array) return value.subarray(0, MAX_REDUCED_ITEMS);
  if (Array.isArray(value) && value.length > MAX_REDUCED_ITEMS) {
    const rest = value.length - MAX_REDUCED_ITEMS;
    return [...value.slice(0, MAX_REDUCED_ITEMS), `[Truncated: ${rest} more]`];
  }
  if (isRecord(value) && !Array.isArray(value)) {
    const size = Object.keys(value).length;
    if (size > MAX_REDUCED_KEYS) return `[Truncated: ${size} entries]`;
  }
  return value;
};

/** Stops as soon as the text is bound to be too long: linked objects can grow it exponentially. */
function createReplacer(reduce: Reduce) {
  const ancestors: { original: object; holder: object }[] = [];
  let minChars = 0;
  const spend = (chars: number) => {
    minChars += chars;
    if (minChars > MAX_LOG_CHARS) throw new LogTooLong();
  };
  return function (this: unknown, _key: string, original: unknown): unknown {
    const isRoot = ancestors.length === 0;
    const value = isRoot ? original : reduce(original);
    spend(typeof value === "string" || value instanceof Uint8Array ? value.length : 1);
    if (typeof value === "bigint") return value.toString();
    if (value instanceof Uint8Array) return describeBytes(value);
    if (!isRecord(original) || !isRecord(value)) return value;

    while (ancestors.length > 0 && ancestors.at(-1)?.holder !== this) ancestors.pop();
    if (ancestors.some(ancestor => ancestor.original === original)) return "[Circular]";
    const holder = value instanceof Error ? describeError(value) : value;
    ancestors.push({ original, holder });
    return holder;
  };
}

function stringify(log: unknown, reduce: Reduce = value => value): string {
  const text = JSON.stringify(log, createReplacer(reduce)) ?? "null";
  if (text.length > MAX_LOG_CHARS) throw new LogTooLong();
  return text;
}

function toText(value: unknown): string | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value.toISOString();
  return typeof value === "string" ? value : undefined;
}

function readHeadline(log: unknown, note: string): string {
  const fields = isRecord(log) ? log : {};
  const headline = HEADLINE_KEYS.map(key => [key, toText(fields[key])?.slice(0, MAX_FIELD_CHARS)]);
  const message = toText(fields.message)?.slice(0, MAX_TRUNCATED_MESSAGE_CHARS) ?? "";
  return JSON.stringify({ ...Object.fromEntries(headline), message, devtools: note });
}

function headlineOf(log: unknown, note: string): string {
  try {
    return readHeadline(log, note);
  } catch {
    return JSON.stringify({ message: "", devtools: "This log could not be read" });
  }
}

function serializeReduced(log: unknown): string {
  const note = `Truncated: this log is over ${MAX_LOG_CHARS} characters long`;
  try {
    return stringify(
      { ...(isRecord(log) ? log : { message: log }), devtools: note },
      reduceLongValue,
    );
  } catch {
    return headlineOf(log, note);
  }
}

/** One log as JSON, whatever it holds: never throws, and never longer than the limit. */
export function serializeLog(log: unknown): string {
  try {
    return stringify(log);
  } catch (error) {
    if (error instanceof LogTooLong) return serializeReduced(log);
    return headlineOf(log, "This log could not be serialized");
  }
}
