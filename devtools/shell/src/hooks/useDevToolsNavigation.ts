import { useCallback, useMemo, useState } from "react";
import { Category } from "@devtools/registry";
import type { Tool, ToolId } from "@devtools/registry";

export const useDevToolsNavigation = (tools: Tool[], initialToolId?: ToolId) => {
  const [startToolId] = useState<ToolId | null>(() =>
    initialToolId && tools.some(t => t.id === initialToolId) ? initialToolId : null,
  );
  const [activeToolId, setActiveToolId] = useState<ToolId | null>(startToolId);

  const categories = useMemo(
    () =>
      Object.values(Category)
        .map(category => ({
          category,
          tools: tools.filter(t => t.category === category),
        }))
        .filter(({ tools }) => tools.length > 0),
    [tools],
  );

  const activeTool = useMemo(
    () => tools.find(t => t.id === activeToolId) ?? null,
    [tools, activeToolId],
  );

  const clearActiveTool = useCallback(() => setActiveToolId(null), []);

  return { activeToolId, setActiveToolId, clearActiveTool, activeTool, categories, startToolId };
};
