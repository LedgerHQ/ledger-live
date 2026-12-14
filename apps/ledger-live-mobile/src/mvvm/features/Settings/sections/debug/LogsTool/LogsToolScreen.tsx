import React, { useEffect, useState } from "react";
import { listen, type Log } from "@ledgerhq/logs";
import { LogsTool } from "@features/flow-settings-debug/native";
import logReport from "~/log-report";
import useExportLogs from "~/components/useExportLogs";

function useDebugLogs(): Log[] {
  const [logs, setLogs] = useState<Log[]>(() => logReport.getLogs());
  useEffect(() => {
    return listen(() => setLogs(logReport.getLogs()));
  }, []);
  return logs;
}

export function LogsToolScreen() {
  const logs = useDebugLogs();
  const onExport = useExportLogs();
  return <LogsTool logs={logs} onExport={onExport} />;
}
