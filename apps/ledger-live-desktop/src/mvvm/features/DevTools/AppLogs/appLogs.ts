import { memoryLogger } from "~/renderer/logger";

/** The logs this app keeps in memory, newest first, the ones "Export logs" writes. */
export const appLogs = {
  getLogs: () => memoryLogger.getMemoryLogs(),
  subscribe: (onLog: (log: unknown) => void) => memoryLogger.subscribe(onLog),
};
