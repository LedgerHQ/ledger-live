import { useCallback, useMemo, useState } from "react";
import { useToolsFromConfig } from "../hooks";
import { useDevToolsStorage } from "../hooks/useDevToolsStorage";
import { useSessionToolLayout, type ToolLayout } from "../hooks/useSessionToolLayout";
import { filterToolsByQuery } from "../utils";
import type { Category, DevToolsConfig, Tool, ToolId } from "@devtools/registry";
import type { ReactNode } from "react";

type CategoryEntry = { category: Category; tools: Tool[] };

interface DevToolsInput {
  config: DevToolsConfig;
  footer?: ReactNode;
  initialToolId?: ToolId;
  onClose?: () => void;
}

const BACK_TO_TOOLS_LABEL = "Back to the tools";
const CLOSE_LABEL = "Back";

export interface DevToolsViewProps {
  categories: CategoryEntry[];
  toolCount: number;
  activeTool: Tool | null;
  selectedCategory: Category | null;
  onSelectCategory: (category: Category) => void;
  layout: ToolLayout;
  onLayoutChange: (layout: ToolLayout) => void;
  query: string;
  onQueryChange: (query: string) => void;
  isSearchActive: boolean;
  visibleGroups: CategoryEntry[];
  onSelectTool: (id: ToolId) => void;
  toolBack: Readonly<{ label: string; onBack: () => void }>;
  footer?: ReactNode;
}

export function useDevToolsViewModel({
  config,
  footer,
  initialToolId,
  onClose,
}: DevToolsInput): DevToolsViewProps {
  const { activeTool, setActiveToolId, clearActiveTool, categories, startToolId } =
    useToolsFromConfig(config, "web", initialToolId);
  useDevToolsStorage(activeTool?.id, setActiveToolId, {
    restoreActiveTool: startToolId === null,
  });

  const [pickedCategory, setPickedCategory] = useState<Category | null>(null);
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useSessionToolLayout();

  const selectedCategory = categories.some(({ category }) => category === pickedCategory)
    ? pickedCategory
    : (categories[0]?.category ?? null);

  const isSearchActive = query.trim().length > 0;
  const visibleGroups = useMemo(
    () =>
      isSearchActive
        ? filterToolsByQuery(categories, query)
        : categories.filter(({ category }) => category === selectedCategory),
    [categories, isSearchActive, query, selectedCategory],
  );

  const onClearTool = useCallback(() => {
    if (activeTool) setPickedCategory(activeTool.category);
    clearActiveTool();
  }, [activeTool, clearActiveTool]);

  const isOnLinkedTool = startToolId !== null && activeTool?.id === startToolId;
  const backLeavesDevTools = onClose !== undefined && isOnLinkedTool;
  const toolBack = backLeavesDevTools
    ? { label: CLOSE_LABEL, onBack: onClose }
    : { label: BACK_TO_TOOLS_LABEL, onBack: onClearTool };

  const onSelectTool = useCallback(
    (id: ToolId) => {
      setQuery("");
      setActiveToolId(id);
    },
    [setActiveToolId],
  );

  const toolCount = categories.reduce((count, { tools }) => count + tools.length, 0);

  return {
    categories,
    toolCount,
    activeTool,
    selectedCategory,
    onSelectCategory: setPickedCategory,
    layout,
    onLayoutChange: setLayout,
    query,
    onQueryChange: setQuery,
    isSearchActive,
    visibleGroups,
    onSelectTool,
    toolBack,
    footer,
  };
}
