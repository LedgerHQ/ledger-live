import React from "react";
import type { LogsToolProps } from "./LogsTool.types";
import { LogsToolView } from "./LogsToolView";
import { useLogsToolViewModel } from "./useLogsToolViewModel";

export function LogsTool(props: LogsToolProps) {
  return <LogsToolView {...useLogsToolViewModel(props)} />;
}
