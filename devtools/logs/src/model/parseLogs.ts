import { isRecord, toLogEntry, type LogEntry } from "./logEntry";

function parseJson(text: string): { value: unknown } | undefined {
  try {
    return { value: JSON.parse(text) };
  } catch {
    return undefined;
  }
}

function parseLines(text: string): unknown[] {
  return text.split("\n").flatMap(line => {
    const parsed = parseJson(line);
    return parsed ? [parsed.value] : [];
  });
}

function findLogs(content: unknown): unknown[] | undefined {
  if (Array.isArray(content)) return content;
  return isRecord(content) ? Object.values(content).find(Array.isArray) : undefined;
}

/** Reads an exported file: a JSON array, an object wrapping one, or one JSON log per line. */
export function parseLogs(text: string): LogEntry[] {
  const json = parseJson(text);
  const logs = json ? findLogs(json.value) : parseLines(text);
  if (!json && logs?.length === 0) throw new Error("not valid JSON nor newline-delimited JSON");
  if (!logs) throw new Error("expected a JSON array of log entries");
  return logs.filter(isRecord).map((log, index) => toLogEntry(log, index));
}
