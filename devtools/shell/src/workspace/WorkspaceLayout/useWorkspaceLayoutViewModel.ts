import { useMemo, useState, type ReactNode } from "react";
import type { DevToolsConfig, Tool, ToolId } from "@devtools/registry";
import { useToolCatalog } from "../../hooks";
import { usePinnedTools } from "../hooks/usePinnedTools";
import { useWorkspaceNavigation } from "../hooks/useWorkspaceNavigation";
import {
  workspaceNavigationInitialState,
  type WorkspaceNavigationState,
} from "../state/workspaceNavigationSlice";
import { normalizeWorkspaceState } from "../url";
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

export const navigationInCatalog = (
  navigation: WorkspaceNavigationState,
  findTool: (id: ToolId) => Tool | undefined,
): WorkspaceNavigationState =>
  normalizeWorkspaceState(navigation, { has: id => findTool(id) !== undefined });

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
