import type { LiveLogsStatus } from "../types";

export const copy = {
  importTitle: "Read an exported logs file",
  importHint:
    "Drop or select the .txt or .json file a user exported from Ledger Wallet (Ctrl+E, or Export logs in Settings › Help).",
  importFile: "Import a logs file",
  importAnother: "Import another file",
  importedFile: "Imported file",
  backToLive: "Back to live logs",
  closeFile: "Close file",
  pause: "Pause",
  resume: "Resume",
  paused: "Paused",
  exportLogs: "Export logs",
  liveOf: (name: string) => `Logs of ${name}`,
  count: (count: number) => (count === 1 ? "1 log" : `${count} logs`),
  noLogs: "No logs yet",
  noMatch: "No logs matching the filter",
  search: "Filter by type or message",
  unreadable: (name: string) => `Could not read "${name}"`,
  unparsable: (name: string, reason: string) => `Could not parse "${name}": ${reason}`,
} as const;

export const statusLabels: Record<LiveLogsStatus, string> = {
  live: "Live",
  waiting: "Waiting",
  disconnected: "Disconnected",
};
