import { useMemo } from "react";
import { useToolsFromConfig } from "../hooks";
import type { DevToolsShellValue } from "../context/shellContext";
import type { DevToolsConfig, ToolId } from "@devtools/registry";

interface DevToolsInput {
  config: DevToolsConfig;
  footer?: React.ReactNode;
  initialToolId?: ToolId;
}

export interface DevToolsViewProps {
  shell: DevToolsShellValue;
  footer?: React.ReactNode;
  startToolId?: ToolId;
}

export function useDevToolsViewModel({
  config,
  footer,
  initialToolId,
}: DevToolsInput): DevToolsViewProps {
  const { categories, startToolId } = useToolsFromConfig(config, "native", initialToolId);
  const shell = useMemo(() => ({ categories, footer }), [categories, footer]);

  return { shell, startToolId: startToolId ?? undefined };
}
