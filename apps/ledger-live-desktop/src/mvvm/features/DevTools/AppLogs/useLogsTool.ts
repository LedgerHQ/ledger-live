import { useMemo } from "react";
import type { DevToolsConfig } from "@devtools/shell";
import { useExportLogs } from "LLD/hooks/useExportLogs";
import { openURL } from "~/renderer/linking";
import { appLogs } from "./appLogs";

type LogsToolProps = Extract<DevToolsConfig[number], { id: "logs" }>["config"];

const live: LogsToolProps["live"] = {
  name: "this app",
  getSnapshot: () => ({ status: "live", logs: appLogs.getLogs() }),
  subscribe: appLogs.subscribe,
};

const onOpenUrl = (url: string) => {
  openURL(url, "OpenURL", {}, { sensitive: true });
};

/** Binds the logs devtool to the logs of the running app, in any build. */
export function useLogsTool(): LogsToolProps {
  const { handleExportLogs } = useExportLogs();
  return useMemo(() => ({ live, onExport: handleExportLogs, onOpenUrl }), [handleExportLogs]);
}
