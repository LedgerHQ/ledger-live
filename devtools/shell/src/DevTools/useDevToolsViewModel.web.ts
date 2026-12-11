import { useCallback, useMemo, useState } from "react";
import { useToolsFromConfig } from "../hooks";
import { useDevToolsStorage } from "../hooks/useDevToolsStorage";
import { useSessionToolLayout, type ToolLayout } from "../hooks/useSessionToolLayout";
import { filterToolsByQuery } from "../utils";
import { RECENT_TAB, type ToolTab } from "../utils/toolTabs";
import type { DevToolsConfig, Tool, ToolId } from "@devtools/registry";
import type { ReactNode } from "react";

type ToolGroup = { category: ToolTab; tools: Tool[] };

interface DevToolsInput {
  config: DevToolsConfig;
  footer?: ReactNode;
  initialToolId?: ToolId;
  onClose?: () => void;
}

const BACK_TO_TOOLS_LABEL = "Back to the tools";
const CLOSE_LABEL = "Back";

export interface DevToolsViewProps {
  tabs: ToolTab[];
  toolCount: number;
  activeTool: Tool | null;
  selectedTab: ToolTab | null;
  onSelectTab: (tab: ToolTab) => void;
  layout: ToolLayout;
  onLayoutChange: (layout: ToolLayout) => void;
  query: string;
  onQueryChange: (query: string) => void;
  isSearchActive: boolean;
  visibleGroups: ToolGroup[];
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
  const { recentToolIds } = useDevToolsStorage(activeTool?.id);

  const recentTools = useMemo(() => {
    const toolById = new Map(categories.flatMap(({ tools }) => tools).map(tool => [tool.id, tool]));
    return recentToolIds.flatMap(id => toolById.get(id) ?? []);
  }, [categories, recentToolIds]);

  const [pickedTab, setPickedTab] = useState<ToolTab | null>(null);
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useSessionToolLayout();

  const tabs = useMemo<ToolTab[]>(() => {
    const categoryTabs: ToolTab[] = categories.map(({ category }) => category);
    return recentTools.length > 0 ? [RECENT_TAB, ...categoryTabs] : categoryTabs;
  }, [categories, recentTools]);
  const selectedTab =
    pickedTab !== null && tabs.includes(pickedTab) ? pickedTab : (tabs[0] ?? null);

  const isSearchActive = query.trim().length > 0;
  const visibleGroups = useMemo<ToolGroup[]>(() => {
    if (isSearchActive) return filterToolsByQuery(categories, query);
    if (selectedTab === RECENT_TAB) return [{ category: RECENT_TAB, tools: recentTools }];
    return categories.filter(({ category }) => category === selectedTab);
  }, [categories, isSearchActive, query, recentTools, selectedTab]);

  const onClearTool = useCallback(() => {
    setPickedTab(null);
    clearActiveTool();
  }, [clearActiveTool]);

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
    tabs,
    toolCount,
    activeTool,
    selectedTab,
    onSelectTab: setPickedTab,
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
