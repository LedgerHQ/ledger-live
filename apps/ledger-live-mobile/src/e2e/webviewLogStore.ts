/**
 * Store for WebView network and console logs collected during e2e tests.
 * Used to attach webapp logs to Allure reports (similar to e2e/desktop WebviewLogCollector).
 * Also stores WebView load errors when the live app fails to load (for debugging).
 */

import { shouldKeepNetworkLog } from "./appNetworkLogStore";

export interface WebviewNetworkLog {
  id?: string;
  timestamp: string;
  method: string;
  url: string;
  status?: number;
  duration?: number;
  failureText?: string;
  pending?: boolean;
  ageMs?: number;
}

export interface WebviewPageStarted {
  pageStarted: true;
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
const MAX_CONSOLE_LOGS = 200;
const MAX_LOAD_ERRORS = 50;

const networkLogs: WebviewNetworkLog[] = [];
const pendingRequests = new Map<string, { entry: WebviewNetworkLog; webview: object }>();
const consoleLogs: WebviewConsoleLog[] = [];
const loadErrors: WebviewLoadError[] = [];

function addFinishedRequest(entry: WebviewNetworkLog) {
  networkLogs.unshift(entry);
  while (networkLogs.length > MAX_NETWORK_LOGS) {
    networkLogs.pop();
  }
}

export const webviewLogStore = {
  addNetworkLog(entry: WebviewNetworkLog | WebviewPageStarted, webview: object) {
    if ("pageStarted" in entry) {
      webviewLogStore.endPendingRequests(webview);
      return;
    }
    if (entry.id && !entry.pending) pendingRequests.delete(entry.id);
    if (!shouldKeepNetworkLog(entry)) return;
    if (entry.id && entry.pending) {
      pendingRequests.set(entry.id, { entry, webview });
      return;
    }
    addFinishedRequest(entry);
  },

  endPendingRequests(webview: object) {
    for (const [id, request] of pendingRequests) {
      if (request.webview !== webview) continue;
      pendingRequests.delete(id);
      const { pending: _, ...entry } = request.entry;
      addFinishedRequest({ ...entry, failureText: "Page closed before the response" });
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
    const oldestPendingFirst = [...pendingRequests.values()].map(({ entry }) => ({
      ...entry,
      ageMs: now - Date.parse(entry.timestamp),
    }));
    return [...oldestPendingFirst, ...networkLogs];
  },

  getConsoleLogs(): WebviewConsoleLog[] {
    return [...consoleLogs];
  },

  getLoadErrors(): WebviewLoadError[] {
    return [...loadErrors];
  },

  clear() {
    networkLogs.length = 0;
    pendingRequests.clear();
    consoleLogs.length = 0;
    loadErrors.length = 0;
  },
};
