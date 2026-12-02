import React from "react";
import { AdvancedLogsView } from "./AdvancedLogsView";
import { useAdvancedLogsViewModel } from "./useAdvancedLogsViewModel";

export default function AdvancedLogs() {
  const { logs, onEvent } = useAdvancedLogsViewModel();

  if (!logs) return null;

  return <AdvancedLogsView logs={logs} onEvent={onEvent} />;
}
