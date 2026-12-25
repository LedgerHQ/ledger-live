import logReport from "~/log-report";

/** The logs this app keeps in memory, newest first, the ones "Export logs" shares. */
export const appLogs = {
  getLogs: () => logReport.getLogs(),
  subscribe: (onLog: (log: unknown) => void) => logReport.subscribe(onLog),
};
