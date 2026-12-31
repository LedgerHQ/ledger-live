import { useEffect, useRef, useState } from "react";
import { isRecord, toLogEntry, type LogEntry } from "../model/logEntry";
import type { LiveLogsSource, LiveLogsStatus } from "../types";

const REFRESH_INTERVAL_MS = 250;

export type LiveLogsView = Readonly<{ status: LiveLogsStatus; entries: readonly LogEntry[] }>;

/** Numbers each log once, so a row keeps its identity while newer logs push it down. */
function createLogReader() {
  const known = new WeakMap<object, LogEntry>();
  let count = 0;
  return (newestFirst: readonly unknown[]): LogEntry[] => {
    const entries: LogEntry[] = [];
    for (let position = newestFirst.length - 1; position >= 0; position--) {
      const log = newestFirst[position];
      if (!isRecord(log)) continue;
      const entry = known.get(log) ?? toLogEntry(log, count++);
      known.set(log, entry);
      entries.push(entry);
    }
    return entries.reverse();
  };
}

/** The logs of the running app, refreshed at a steady pace. While paused it keeps the last ones and unsubscribes. */
export function useLiveLogs(live: LiveLogsSource | undefined, isPaused: boolean): LiveLogsView {
  const [view, setView] = useState<LiveLogsView>({ status: "waiting", entries: [] });
  const reader = useRef<ReturnType<typeof createLogReader>>(null);

  useEffect(() => {
    if (!live || isPaused) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = undefined;
      reader.current ??= createLogReader();
      const { status, logs } = live.getSnapshot();
      setView({ status, entries: reader.current(logs) });
    };
    const unsubscribe = live.subscribe(() => {
      timer ??= setTimeout(refresh, REFRESH_INTERVAL_MS);
    });
    refresh();
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [live, isPaused]);

  return view;
}
