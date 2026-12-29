import { useCallback, useEffect, useMemo, useRef } from "react";
import type { ToolId } from "@devtools/registry";
import type { WorkspaceVariant } from "../../hooks/useWorkspaceVariant";
import type { SidebarGroupEntry } from "../../types";
import { useSessionExpandedGroup } from "../../hooks/useSessionExpandedGroup";
import { useSessionSidebarCollapsed } from "../../hooks/useSessionSidebarCollapsed";

export type WorkspaceSidebarProps = Readonly<{
  variant: WorkspaceVariant;
  groups: readonly SidebarGroupEntry[];
  theme: "light" | "dark";
  focusedToolId?: ToolId;
  otherPaneToolId?: ToolId;
  onOpen: (id: ToolId) => void;
  onOpenInSplit: (id: ToolId) => void;
}>;

/** The focused tool when its group shows it, so no group entry is active; its group's key otherwise. */
export function activeSidebarValue(
  groups: readonly SidebarGroupEntry[],
  isShown: (groupKey: string) => boolean,
  focusedToolId: ToolId | undefined,
): string {
  if (!focusedToolId) return "";
  const holders = groups.filter(group => group.tools.some(tool => tool.id === focusedToolId));
  if (holders.some(group => isShown(group.key))) return focusedToolId;
  return holders[0]?.key ?? "";
}

/** Lumen calls `onActiveChange` after each entry click, so the entries act themselves and the sidebar only mirrors the focus. */
export function useWorkspaceSidebarViewModel({
  variant,
  groups,
  theme,
  focusedToolId,
  otherPaneToolId,
  onOpen,
  onOpenInSplit,
}: WorkspaceSidebarProps) {
  const [expandedGroup, toggleGroup, expandGroup] = useSessionExpandedGroup();
  const [isCollapsedByUser, setCollapsed] = useSessionSidebarCollapsed();
  const isRail = variant === "standard";
  const collapsed = isRail || isCollapsedByUser;
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const dropSidebarFocus = () => {
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && navRef.current?.contains(focused)) focused.blur();
    };
    window.addEventListener("blur", dropSidebarFocus);
    return () => window.removeEventListener("blur", dropSidebarFocus);
  }, []);

  const isGroupExpanded = useCallback(
    (key: string) => !collapsed && expandedGroup === key,
    [collapsed, expandedGroup],
  );

  const active = useMemo(
    () => activeSidebarValue(groups, isGroupExpanded, focusedToolId),
    [groups, isGroupExpanded, focusedToolId],
  );

  const pressGroup = useCallback(
    (key: string) => {
      if (!collapsed) return toggleGroup(key);
      expandGroup(key);
      setCollapsed(false);
    },
    [collapsed, toggleGroup, expandGroup, setCollapsed],
  );

  return {
    navRef,
    isRail,
    groups,
    theme,
    active,
    collapsed,
    setCollapsed,
    isGroupExpanded,
    pressGroup,
    focusedToolId,
    otherPaneToolId,
    onOpen,
    onOpenInSplit,
  };
}

export type WorkspaceSidebarViewModel = ReturnType<typeof useWorkspaceSidebarViewModel>;
