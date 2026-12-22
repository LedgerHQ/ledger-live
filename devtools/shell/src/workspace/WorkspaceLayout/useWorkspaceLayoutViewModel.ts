import { useMemo, useState, type ReactNode } from "react";
import type { DevToolsConfig, Tool, ToolId } from "@devtools/registry";
import { useToolCatalog } from "../../hooks";
import { usePinnedTools } from "../hooks/usePinnedTools";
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

/** Drops the ids the catalog does not hold, so the panes and the split toggle never point at a missing tool. */
export function navigationInCatalog(
  navigation: WorkspaceNavigationState,
  findTool: (id: ToolId) => Tool | undefined,
): WorkspaceNavigationState {
  const known = (id?: ToolId) => (id && findTool(id) ? id : undefined);
  const tabs = navigation.tabs.filter(id => known(id));
  const active = known(navigation.active);
  const split = active ? known(navigation.split) : undefined;
  return { tabs, ...(active && { active }), ...(split && split !== active && { split }) };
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
