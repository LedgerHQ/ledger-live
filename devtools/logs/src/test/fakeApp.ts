import type { LiveLogsSource, LiveLogsStatus } from "../types";

/** A running app whose logs a test writes. */
export function createFakeApp(initialLogs: readonly unknown[] = []) {
  let logs = [...initialLogs];
  let status: LiveLogsStatus = "live";
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach(onChange => onChange());
  const live: LiveLogsSource = {
    name: "this app",
    getSnapshot: () => ({ status, logs }),
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
  return {
    live,
    isListenedTo: () => listeners.size > 0,
    write(log: unknown) {
      logs = [log, ...logs];
      notify();
    },
    setStatus(next: LiveLogsStatus) {
      status = next;
      notify();
    },
  };
}
