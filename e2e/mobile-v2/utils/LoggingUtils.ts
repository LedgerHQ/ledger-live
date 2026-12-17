import { addAttachment } from "@wdio/allure-reporter";
import {
  extractSwapInitError,
  type SwapInitLogEntry,
} from "@ledgerhq/live-e2e-shared/swapInitError";

const stderrChunks: string[] = [];
const originalStderrWrite = process.stderr.write.bind(process.stderr);

type WriteCallback = (err?: Error | null) => void;

function captureStderr(chunk: string | Uint8Array, callback?: WriteCallback): boolean;
function captureStderr(
  chunk: string | Uint8Array,
  encoding?: BufferEncoding,
  callback?: WriteCallback,
): boolean;
function captureStderr(
  chunk: string | Uint8Array,
  encodingOrCallback?: BufferEncoding | WriteCallback,
  callback?: WriteCallback,
): boolean {
  stderrChunks.push(typeof chunk === "string" ? chunk : chunk.toString());
  if (typeof encodingOrCallback === "function") {
    return originalStderrWrite(chunk, encodingOrCallback);
  }
  return originalStderrWrite(chunk, encodingOrCallback, callback);
}

export function installStderrCapture(): void {
  process.stderr.write = captureStderr;
}

export function uninstallStderrCapture(): void {
  process.stderr.write = originalStderrWrite;
}

export function resetStderrCapture(): void {
  stderrChunks.length = 0;
}

export async function attachStderrToAllure(): Promise<void> {
  const stderrText = stderrChunks.join("").trim();
  if (stderrText) {
    await addAttachment("Test execution stderr", stderrText, "text/plain");
  }
}

// --- Bridge / webview logs formatting and Allure attachment ---

const TS_WIDTH = 28;
const LEVEL_WIDTH = 7;
const INDENT = "  ";
const CONSOLE_KEEP_LEVELS = new Set(["warn", "warning", "error"]);

type WebviewConsoleEntry = { timestamp?: string; level?: string; text?: string };
type AppLogRecord = { type?: string; message?: string; data?: unknown; date?: string };

type ParsedLogsPayload = {
  appLogs?: unknown;
  appNetworkLogs?: unknown[];
  appNetworkSummary?: { total: number; peakInFlight: number; byHost: Record<string, number> };
  webviewNetworkLogs?: unknown[];
  webviewConsoleLogs?: WebviewConsoleEntry[];
  webviewLoadErrors?: unknown[];
};

function stripConsoleFormatting(text: string): string {
  return text
    .replace(/%c/g, "")
    .replace(/background:\s*#[0-9a-fA-F]+\s*;\s*color:\s*#[0-9a-fA-F]+\s*;?/g, "")
    .replace(/color:\s*#[0-9a-fA-F]+\s*;?/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function parseJsonFrom(text: string, start: number): unknown {
  try {
    return JSON.parse(text.slice(start));
  } catch {
    return undefined;
  }
}

function splitSummaryAndJson(text: string): { summary: string; body: string | null } {
  const jsonStarts = [text.indexOf("{"), text.indexOf("[")]
    .filter(start => start !== -1)
    .toSorted((a, b) => a - b);
  for (const start of jsonStarts) {
    const parsed = parseJsonFrom(text, start);
    if (parsed !== undefined) {
      const summary = text.slice(0, start).trim();
      return { summary: summary || "(JSON)", body: JSON.stringify(parsed, null, 2) };
    }
  }
  return { summary: text, body: null };
}

function formatWebviewConsoleLogs(entries: WebviewConsoleEntry[]): string {
  const lines = [
    "TIMESTAMP                      | LEVEL   | MESSAGE",
    "-------------------------------|---------|--------",
  ];

  for (const entry of entries) {
    const level = (entry.level ?? "log").toLowerCase();
    if (!CONSOLE_KEEP_LEVELS.has(level)) continue;

    const ts = (entry.timestamp ?? "").slice(0, TS_WIDTH).padEnd(TS_WIDTH);
    const cleaned = stripConsoleFormatting((entry.text ?? "").replaceAll("\n", " "));
    const { summary, body } = splitSummaryAndJson(cleaned);
    const summaryLine = body && summary.length > 120 ? `${summary.slice(0, 120)}…` : summary;

    lines.push(`${ts} | ${level.toUpperCase().padEnd(LEVEL_WIDTH)} | ${summaryLine}`);
    if (body) {
      for (const line of body.split("\n")) lines.push(INDENT + line);
    }
  }

  return lines.join("\n");
}

function appLogsAsEntries(appLogs: unknown): SwapInitLogEntry[] {
  if (typeof appLogs === "string") {
    return appLogs.split("\n").map(line => ({ text: line }));
  }
  if (!Array.isArray(appLogs)) return [];
  return appLogs.map((entry: AppLogRecord | null | undefined) => {
    const data = entry?.data === undefined ? "" : ` ${JSON.stringify(entry.data)}`;
    return { timestamp: entry?.date, level: entry?.type, text: `${entry?.message ?? ""}${data}` };
  });
}

/** Parses the serialized bridge `getLogs()` payload and attaches each section to Allure. */
export async function attachFailureLogsToAllure(logsPayload: string): Promise<void> {
  let parsed: ParsedLogsPayload;
  try {
    parsed = JSON.parse(logsPayload);
  } catch {
    parsed = { appLogs: logsPayload };
  }

  const appLogsValue = parsed.appLogs ?? logsPayload;
  const swapInitError = extractSwapInitError([
    ...appLogsAsEntries(appLogsValue),
    ...(parsed.webviewConsoleLogs ?? []),
  ]);
  if (swapInitError) {
    await addAttachment("⚠️ Swap-init error", swapInitError, "text/plain");
  }

  const appLogsIsString = typeof appLogsValue === "string";
  await addAttachment(
    "App Logs",
    appLogsIsString ? appLogsValue : JSON.stringify(appLogsValue, null, 2),
    appLogsIsString ? "text/plain" : "application/json",
  );

  if (parsed.webviewNetworkLogs?.length) {
    await addAttachment(
      "Webview Network Logs",
      JSON.stringify(parsed.webviewNetworkLogs, null, 2),
      "application/json",
    );
  }

  if (parsed.appNetworkLogs?.length) {
    await addAttachment(
      "App Network Logs",
      JSON.stringify(parsed.appNetworkLogs, null, 2),
      "application/json",
    );
  }

  if (parsed.appNetworkSummary) {
    await addAttachment(
      "App Network Summary",
      JSON.stringify(parsed.appNetworkSummary, null, 2),
      "application/json",
    );
  }

  if (parsed.webviewConsoleLogs?.length) {
    await addAttachment(
      "Webview Console Logs",
      formatWebviewConsoleLogs(parsed.webviewConsoleLogs),
      "text/plain",
    );
  }

  if (parsed.webviewLoadErrors?.length) {
    await addAttachment(
      "Webview Load Errors",
      JSON.stringify(parsed.webviewLoadErrors, null, 2),
      "application/json",
    );
  }
}
