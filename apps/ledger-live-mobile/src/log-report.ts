import { listen, Log } from "@ledgerhq/logs";
import { getEnv } from "@shared/env";

const logs: Log[] = [];
const listeners = new Set<(log: Log) => void>();
export default {
  logReportInit: () => {
    listen(log => {
      const logLimit = getEnv("EXPORT_MAX_LOGS");
      const excludedLogTypes = getEnv("EXPORT_EXCLUDED_LOG_TYPES").split(",");

      if (!excludedLogTypes.includes(log.type)) {
        logs.unshift(log);

        while (logs.length > logLimit) {
          logs.pop();
        }

        for (const listener of listeners) listener(log);
      }
    });
  },
  getLogs: () => logs,
  subscribe: (listener: (log: Log) => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
