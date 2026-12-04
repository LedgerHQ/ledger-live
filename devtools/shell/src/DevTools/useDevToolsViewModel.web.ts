import { useToolsFromConfig } from "../hooks";
import { useDevToolsStorage } from "../hooks/useDevToolsStorage";
import type { Category, DevToolsConfig, Tool, ToolId } from "@devtools/registry";
import type { ReactNode } from "react";

interface DevToolsInput {
  config: DevToolsConfig;
  footer?: ReactNode;
  initialToolId?: ToolId;
}

export interface DevToolsViewProps {
  categories: Array<{ category: Category; tools: Tool[] }>;
  activeTool: Tool | null;
  recentToolIds: ToolId[];
  onSelectTool: (id: ToolId) => void;
  onClearTool: () => void;
  footer?: ReactNode;
}

export function useDevToolsViewModel({
  config,
  footer,
  initialToolId,
}: DevToolsInput): DevToolsViewProps {
  const { activeTool, setActiveToolId, clearActiveTool, categories, startToolId } =
    useToolsFromConfig(config, "web", initialToolId);
  const { recentToolIds } = useDevToolsStorage(activeTool?.id, setActiveToolId, {
    restoreActiveTool: startToolId === null,
  });

  return {
    categories,
    activeTool,
    recentToolIds,
    onSelectTool: setActiveToolId,
    onClearTool: clearActiveTool,
    footer,
  };
}
