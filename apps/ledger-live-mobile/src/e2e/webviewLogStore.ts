/**
 * Store for WebView network and console logs collected during e2e tests.
 * Used to attach webapp logs to Allure reports (similar to e2e/desktop WebviewLogCollector).
 * Also stores WebView load errors when the live app fails to load (for debugging).
 */

import { shouldKeepNetworkLog } from "./appNetworkLogStore";

export interface WebviewNetworkLog {
  timestamp: string;
  method: string;
  url: string;
  id?: string;
  pageId?: string;
  phase?: "start" | "end" | "pending";
  startedAt?: string;
  transport?: "fetch" | "xhr";
  status?: number;
  duration?: number;
  failureText?: string;
  outcome?: "aborted" | "timeout" | "error" | "abandoned";
}

export interface WebviewConsoleLog {
  timestamp: string;
  level: string;
  text: string;
}

export interface WebviewLoadError {
  timestamp: string;
  source: string;
  message: string;
  details?: string;
}

const MAX_NETWORK_LOGS = 500;
const MAX_PENDING_NETWORK_REQUESTS = 200;
const MAX_CONSOLE_LOGS = 200;
const MAX_LOAD_ERRORS = 50;

const networkLogs: WebviewNetworkLog[] = [];
const pendingNetworkRequests = new Map<string, WebviewNetworkLog>();
const consoleLogs: WebviewConsoleLog[] = [];
const loadErrors: WebviewLoadError[] = [];

function trackPendingRequest(entry: WebviewNetworkLog) {
  if (!entry.id || !shouldKeepNetworkLog(entry)) return;
  pendingNetworkRequests.set(entry.id, entry);
  if (pendingNetworkRequests.size > MAX_PENDING_NETWORK_REQUESTS) {
    const [oldestId] = pendingNetworkRequests.keys();
    pendingNetworkRequests.delete(oldestId);
  }
}

function ageAt(entry: WebviewNetworkLog, now: number): number | undefined {
  const startedAtMs = Date.parse(entry.startedAt ?? entry.timestamp);
  return Number.isNaN(startedAtMs) ? undefined : now - startedAtMs;
}

function addFinishedLog(entry: WebviewNetworkLog) {
  networkLogs.unshift(entry);
  while (networkLogs.length > MAX_NETWORK_LOGS) {
    networkLogs.pop();
  }
}

export const webviewLogStore = {
  addNetworkLog(entry: WebviewNetworkLog) {
    if (entry.phase === "start") {
      trackPendingRequest(entry);
      return;
    }
    if (entry.id) pendingNetworkRequests.delete(entry.id);
    if (!shouldKeepNetworkLog(entry)) return;
    addFinishedLog(entry);
  },

  /** Ends the pending requests of a page that no longer runs. */
  closePage(pageId: string) {
    const now = Date.now();
    for (const [id, entry] of pendingNetworkRequests) {
      if (entry.pageId !== pageId) continue;
      pendingNetworkRequests.delete(id);
      addFinishedLog({
        ...entry,
        phase: "end",
        timestamp: new Date(now).toISOString(),
        duration: ageAt(entry, now),
        outcome: "abandoned",
        failureText: "Page closed before the response",
      });
    }
  },

  addConsoleLog(entry: WebviewConsoleLog) {
    consoleLogs.unshift(entry);
    while (consoleLogs.length > MAX_CONSOLE_LOGS) {
      consoleLogs.pop();
    }
  },

  /** Record a WebView load error (onError, renderError) for e2e debugging when live app does not load */
  addLoadError(entry: WebviewLoadError) {
    loadErrors.unshift(entry);
    while (loadErrors.length > MAX_LOAD_ERRORS) {
      loadErrors.pop();
    }
  },

  getNetworkLogs(): WebviewNetworkLog[] {
    const now = Date.now();
    const pending = [...pendingNetworkRequests.values()]
      .reverse()
      .map(entry => ({ ...entry, phase: "pending" as const, duration: ageAt(entry, now) }));
    return [...pending, ...networkLogs];
  },

  getConsoleLogs(): WebviewConsoleLog[] {
    return [...consoleLogs];
  },

  getLoadErrors(): WebviewLoadError[] {
    return [...loadErrors];
  },

  clear() {
    networkLogs.length = 0;
    pendingNetworkRequests.clear();
    consoleLogs.length = 0;
    loadErrors.length = 0;
  },
};
