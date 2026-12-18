import { useCallback, useMemo } from "react";
import {
  tools as registry,
  type DevToolsConfig,
  type Tool,
  type ToolId,
  type ToolPlatform,
} from "@devtools/registry";
import { filterToolsByPlatform, filterToolsByQuery, groupToolsByCategory } from "../utils";
import { lazyComponentsById } from "../DevTools";

function resolveTools(config: DevToolsConfig): Tool[] {
  return config.map(item => {
    const tool = registry[item.id];
    if (!tool) {
      throw new Error(`Unknown devtools tool id: "${item.id}"`);
    }
    return { id: item.id, ...tool, component: lazyComponentsById[item.id] };
  });
}

export function useToolCatalog(config: DevToolsConfig, platform: ToolPlatform) {
  const tools = useMemo(
    () => filterToolsByPlatform(resolveTools(config), platform),
    [config, platform],
  );

  const categories = useMemo(() => groupToolsByCategory(tools), [tools]);

  const toolById = useMemo(
    () => new Map(categories.flatMap(entry => entry.tools).map(tool => [tool.id, tool])),
    [categories],
  );
  const findTool = useCallback((id: ToolId) => toolById.get(id), [toolById]);

  const search = useCallback(
    (query: string) => filterToolsByQuery(categories, query),
    [categories],
  );

  return { tools, categories, findTool, search };
}
