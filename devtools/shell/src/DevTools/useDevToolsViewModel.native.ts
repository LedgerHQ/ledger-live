import { useMemo } from "react";
import { useDevToolsNavigation, useToolCatalog } from "../hooks";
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
  const { tools, categories } = useToolCatalog(config, "native");
  const { startToolId } = useDevToolsNavigation(tools, initialToolId);
  const shell = useMemo(() => ({ categories, footer }), [categories, footer]);

  return { shell, startToolId: startToolId ?? undefined };
}
