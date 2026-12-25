import { useMemo, useState, type ReactNode } from "react";
import type { DevToolsConfig } from "@devtools/registry";
import { useToolCatalog } from "../../hooks";
import { usePinnedTools } from "../hooks/usePinnedTools";
import { useWorkspaceVariant } from "../hooks/useWorkspaceVariant";
import { useWorkspaceNavigation } from "../hooks/useWorkspaceNavigation";
import type { WorkspaceNavigationChange, WorkspaceNavigationState } from "../state/types";
import type { KnownTools } from "../url";
import { sidebarGroups } from "../utils/sidebarGroups";
import type { WorkspaceStatus } from "../components/WorkspaceTopBar/WorkspaceTopBar";

export type WorkspaceLayoutProps = Readonly<{
  config: DevToolsConfig;
  theme: "light" | "dark";
  /** What the host puts in the settings popover. */
  settings?: ReactNode;
  status?: WorkspaceStatus;
  /** The host owns the navigation when set, and `onNavigationChange` reports every change. */
  navigation?: WorkspaceNavigationState;
  onNavigationChange?: (next: WorkspaceNavigationState, change: WorkspaceNavigationChange) => void;
  /** The navigation the workspace starts from when it keeps it in memory. */
  defaultNavigation?: WorkspaceNavigationState;
}>;

export function useWorkspaceLayoutViewModel({
  config,
  theme,
  settings,
  status,
  navigation: controlledNavigation,
  onNavigationChange,
  defaultNavigation,
}: WorkspaceLayoutProps) {
  const catalog = useToolCatalog(config, "web");
  const { findTool } = catalog;
  const knownTools = useMemo<KnownTools>(
    () => ({ has: id => findTool(id) !== undefined }),
    [findTool],
  );
  const navigation = useWorkspaceNavigation({
    navigation: controlledNavigation,
    defaultNavigation,
    onNavigationChange,
    knownTools,
  });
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
