import { allure } from "jest-allure2-reporter/api";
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

export function installConsoleCapture(): void {
  process.stderr.write = captureStderr;
}

export function uninstallConsoleCapture(): void {
  process.stderr.write = originalStderrWrite;
}

export function resetStderrCaptureForCurrentTest(): void {
  stderrChunks.length = 0;
}

export function getCapturedStderr(): string {
  return stderrChunks.join("");
}

/**
 * Attach test execution stderr to Allure.
 * If a Speculos failure stored stderr in global (e.g. during beforeAll),
 * uses that snapshot so it appears in the Test body; otherwise uses live capture.
 */
export async function attachTestExecutionConsoleToAllure(): Promise<void> {
  const stderrText = globalThis.speculosFailureStderr ?? getCapturedStderr();
  if (globalThis.speculosFailureStderr !== undefined) {
    globalThis.speculosFailureStderr = undefined;
  }
  if (stderrText.trim() !== "")
    await allure.attachment("Test execution stderr", stderrText.trim(), "text/plain");
}

export async function attachSpeculosStartupErrorToAllure(): Promise<void> {
  const message = globalThis.speculosStartupErrorMessage;
  if (message?.trim()) {
    await allure.attachment("Speculos startup error", message, "text/plain");
    globalThis.speculosStartupErrorMessage = undefined;
  }
}

// --- Webview / app logs formatting and Allure attachment ---

const TS_WIDTH = 28;
const LEVEL_WIDTH = 7;
const INDENT = "  ";

type WebviewConsoleEntry = { timestamp?: string; level?: string; text?: string };

function stripConsoleFormatting(text: string): string {
  return text
    .replace(/%c\s*\[[^\]]*\]\s*/g, "") // %c[WindowMessage]
    .replace(/%c[^%]*?(?=\s*\{|$)/g, "") // %c anything before { or EOL
    .replace(/\s*background:\s*#[0-9a-fA-F]+\s*;\s*color:\s*#[0-9a-fA-F]+\s*;?\s*/g, "")
    .replace(/\s*color:\s*#[0-9a-fA-F]+\s*;?\s*/g, "")
    .trim();
}

function splitSummaryAndJson(text: string): { summary: string; body: string | null } {
  const brace = text.indexOf("{");
  const bracket = text.indexOf("[");
  const jsonStart = brace === -1 ? bracket : bracket === -1 ? brace : Math.min(brace, bracket);
  if (jsonStart === -1) {
    return { summary: text, body: null };
  }
  const summary = text.slice(0, jsonStart).trim();
  const jsonStr = text.slice(jsonStart);
  try {
    const parsed = JSON.parse(jsonStr);
    const body = JSON.stringify(parsed, null, 2);
    return { summary: summary || "(JSON)", body };
  } catch {
    return {
      summary: text.slice(0, 200) + (text.length > 200 ? "…" : ""),
      body: null,
    };
  }
}

const CONSOLE_KEEP_LEVELS = new Set(["warn", "warning", "error"]);

function formatWebviewConsoleLogs(entries: WebviewConsoleEntry[]): string {
  const lines: string[] = [
    "TIMESTAMP                      | LEVEL   | MESSAGE",
    "-------------------------------|---------|--------",
  ];
  const kept = entries.filter(e => CONSOLE_KEEP_LEVELS.has((e.level ?? "log").toLowerCase()));

  for (const e of kept) {
    const ts = (e.timestamp ?? "").slice(0, TS_WIDTH).padEnd(TS_WIDTH);
    const level = (e.level ?? "log").toUpperCase().padEnd(LEVEL_WIDTH);
    const raw = (e.text ?? "").replaceAll("\n", " ");
    const cleaned = stripConsoleFormatting(raw);
    const { summary, body } = splitSummaryAndJson(cleaned);
    const summaryLine = summary.length > 120 ? summary.slice(0, 120) + "…" : summary;
    lines.push(`${ts} | ${level} | ${summaryLine}`);
    if (body) {
      body.split("\n").forEach(line => lines.push(INDENT + line));
    }
  }

  return lines.join("\n");
}

/** The fields of `@ledgerhq/logs`' `Log` that survive the bridge's JSON round-trip. */
type AppLogRecord = { type?: string; message?: string; data?: unknown; date?: string };

/** `data` is folded into the text so a signature nested inside it still matches. */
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

type ParsedLogsPayload = {
  appLogs?: unknown;
  appNetworkLogs?: unknown[];
  appNetworkSummary?: {
    total: number;
    peakInFlight: number;
    byHost: Record<string, number>;
    launchRules?: {
      argKeys: string[];
      received: boolean;
      length: number;
      preset?: string;
      applied?: number;
      error?: string;
    };
    mocks?: {
      mockedTotal: number;
      passthroughTotal: number;
      mockedUrls: Record<string, number>;
      passthroughUrls: Record<string, number>;
    };
  };
  webviewNetworkLogs?: unknown[];
  webviewConsoleLogs?: WebviewConsoleEntry[];
  webviewLoadErrors?: unknown[];
};

/** Attaches only the network sections of a logs payload, for a run that did not fail. */
export async function attachNetworkLogsToAllure(logsPayload: string): Promise<void> {
  if (!logsPayload) return;
  const parsed: ParsedLogsPayload = JSON.parse(logsPayload);
  const { appNetworkLogs, appNetworkSummary } = parsed;
  if (appNetworkLogs?.length) {
    await allure.attachment(
      "App Network Logs",
      JSON.stringify(appNetworkLogs, null, 2),
      "application/json",
    );
  }
  if (appNetworkSummary) {
    await allure.attachment(
      "App Network Summary",
      JSON.stringify(appNetworkSummary, null, 2),
      "application/json",
    );
  }
}

/** For every spec of a run: only a run whose app applied in-app mocks has anything to report. */
export async function attachNetworkLogsToAllureWhenMocked(logsPayload: string): Promise<void> {
  if (!logsPayload) return;
  const parsed: ParsedLogsPayload = JSON.parse(logsPayload);
  if (!parsed.appNetworkSummary?.mocks) return;
  await attachNetworkLogsToAllure(logsPayload);
}

/** Parse a serialized logs payload and attach each section it carries to Allure. */
export async function attachFailureLogsToAllure(logsPayload: string): Promise<void> {
  let parsed: ParsedLogsPayload;
  try {
    parsed = JSON.parse(logsPayload);
  } catch {
    parsed = { appLogs: logsPayload };
  }

  // A raw (non-JSON) payload renders legibly as text/plain, not as one escaped JSON line.
  const appLogsValue = parsed.appLogs ?? logsPayload;
  const appLogsIsString = typeof appLogsValue === "string";

  // Attached first: the failure message names this attachment (QAA-1521). Both sources are scanned
  // because either side of the wallet-api call can be the one that breaks.
  const swapInitError = extractSwapInitError([
    ...appLogsAsEntries(appLogsValue),
    ...(parsed.webviewConsoleLogs ?? []),
  ]);
  if (swapInitError) {
    await allure.attachment("⚠️ Swap-init error", swapInitError, "text/plain");
  }

  await allure.attachment(
    "App Logs",
    appLogsIsString ? appLogsValue : JSON.stringify(appLogsValue, null, 2),
    appLogsIsString ? "text/plain" : "application/json",
  );
  parsed.appLogs = undefined;

  if (parsed.webviewNetworkLogs?.length) {
    await allure.attachment(
      "Webview Network Logs",
      JSON.stringify(parsed.webviewNetworkLogs, null, 2),
      "application/json",
    );
    parsed.webviewNetworkLogs = undefined;
  }

  if (parsed.appNetworkLogs?.length) {
    await allure.attachment(
      "App Network Logs",
      JSON.stringify(parsed.appNetworkLogs, null, 2),
      "application/json",
    );
    parsed.appNetworkLogs = undefined;
  }

  // Peak concurrency answers "was the fan-out bounded?" in one number, without having to
  // read several hundred individual entries.
  if (parsed.appNetworkSummary) {
    await allure.attachment(
      "App Network Summary",
      JSON.stringify(parsed.appNetworkSummary, null, 2),
      "application/json",
    );
    parsed.appNetworkSummary = undefined;
  }

  if (parsed.webviewConsoleLogs?.length) {
    await allure.attachment(
      "Webview Console Logs",
      formatWebviewConsoleLogs(parsed.webviewConsoleLogs),
      "text/plain",
    );
    parsed.webviewConsoleLogs = undefined;
  }

  if (parsed.webviewLoadErrors?.length) {
    await allure.attachment(
      "Webview Load Errors",
      JSON.stringify(parsed.webviewLoadErrors, null, 2),
      "application/json",
    );
    parsed.webviewLoadErrors = undefined;
  }
}
