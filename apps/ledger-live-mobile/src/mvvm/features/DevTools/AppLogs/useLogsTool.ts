import { useMemo } from "react";
import type { DevToolsConfig } from "@devtools/shell";
import useExportLogs from "~/components/useExportLogs";
import { appLogs } from "./appLogs";

type LogsToolProps = Extract<DevToolsConfig[number], { id: "logs" }>["config"];

const live: LogsToolProps["live"] = {
  name: "this app",
  getSnapshot: () => ({ status: "live", logs: appLogs.getLogs() }),
  subscribe: appLogs.subscribe,
};

/** Binds the logs devtool to the logs of the running app, in any build. */
export function useLogsTool(): LogsToolProps {
  const onExport = useExportLogs();
  return useMemo(() => ({ live, onExport }), [onExport]);
}
