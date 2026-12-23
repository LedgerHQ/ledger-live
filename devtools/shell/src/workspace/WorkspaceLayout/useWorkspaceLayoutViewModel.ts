import { useMemo, useState, type ReactNode } from "react";
import type { DevToolsConfig, Tool, ToolId } from "@devtools/registry";
import { useToolCatalog } from "../../hooks";
import { usePinnedTools } from "../hooks/usePinnedTools";
import { useWorkspaceVariant } from "../hooks/useWorkspaceVariant";
import { useWorkspaceNavigation } from "../hooks/useWorkspaceNavigation";
import {
  workspaceNavigationInitialState,
  type WorkspaceNavigationState,
} from "../state/workspaceNavigationSlice";
import { sidebarGroups } from "../utils/sidebarGroups";
import type { WorkspaceStatus } from "../components/WorkspaceTopBar/WorkspaceTopBar";

export type WorkspaceLayoutProps = Readonly<{
  config: DevToolsConfig;
  theme: "light" | "dark";
  /** What the host puts in the settings popover. */
  settings?: ReactNode;
  status?: WorkspaceStatus;
  defaultNavigation?: WorkspaceNavigationState;
}>;

/**
 * Drops the ids the catalog does not hold, so the panes and the split toggle never point at a
 * missing tool. A dropped active tool hands the main pane to a remaining tab.
 */
export function navigationInCatalog(
  navigation: WorkspaceNavigationState,
  findTool: (id: ToolId) => Tool | undefined,
): WorkspaceNavigationState {
  const tabs = navigation.tabs.filter(id => findTool(id));
  const open = (id?: ToolId) => (id && tabs.includes(id) ? id : undefined);
  const keptSplit = open(navigation.split);
  const active = open(navigation.active) ?? tabs.find(id => id !== keptSplit) ?? keptSplit;
  const split = keptSplit === active ? undefined : keptSplit;
  return { tabs, ...(active && { active }), ...(split && { split }) };
}

export function useWorkspaceLayoutViewModel({
  config,
  theme,
  settings,
  status,
  defaultNavigation,
}: WorkspaceLayoutProps) {
  const catalog = useToolCatalog(config, "web");
  const navigation = useWorkspaceNavigation(
    navigationInCatalog(defaultNavigation ?? workspaceNavigationInitialState, catalog.findTool),
  );
  const { pinnedToolIds } = usePinnedTools();
  const [isSearchOpen, setSearchOpen] = useState(false);
  const variant = useWorkspaceVariant();

  const groups = useMemo(
    () => sidebarGroups(catalog.categories, pinnedToolIds),
    [catalog.categories, pinnedToolIds],
  );
  const tabs = useMemo(
    () => navigation.tabs.flatMap(id => catalog.findTool(id) ?? []),
    [navigation.tabs, catalog],
  );
  const activeTool = navigation.active ? catalog.findTool(navigation.active) : undefined;
  const splitTool = navigation.split ? catalog.findTool(navigation.split) : undefined;

  return {
    variant,
    theme,
    settings,
    status,
    catalog,
    groups,
    tabs,
    activeTool,
    splitTool,
    isSearchOpen,
    setSearchOpen,
    openSearch: () => setSearchOpen(true),
    canSplit: tabs.length > 1,
    navigation,
  };
}

export type WorkspaceLayoutViewModel = ReturnType<typeof useWorkspaceLayoutViewModel>;
