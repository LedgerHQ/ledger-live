import { useCallback, useEffect, useMemo, useRef } from "react";
import type { ToolId } from "@devtools/registry";
import type { SidebarGroupEntry } from "../../types";
import { useSessionExpandedGroup } from "../../hooks/useSessionExpandedGroup";

export type WorkspaceSidebarProps = Readonly<{
  groups: readonly SidebarGroupEntry[];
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
  groups,
  focusedToolId,
  otherPaneToolId,
  onOpen,
  onOpenInSplit,
}: WorkspaceSidebarProps) {
  const [expandedGroup, toggleGroup] = useSessionExpandedGroup();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const dropSidebarFocus = () => {
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && navRef.current?.contains(focused)) focused.blur();
    };
    window.addEventListener("blur", dropSidebarFocus);
    return () => window.removeEventListener("blur", dropSidebarFocus);
  }, []);

  const isGroupExpanded = useCallback((key: string) => expandedGroup === key, [expandedGroup]);

  const active = useMemo(
    () => activeSidebarValue(groups, isGroupExpanded, focusedToolId),
    [groups, isGroupExpanded, focusedToolId],
  );

  return {
    navRef,
    groups,
    active,
    isGroupExpanded,
    pressGroup: toggleGroup,
    focusedToolId,
    otherPaneToolId,
    onOpen,
    onOpenInSplit,
  };
}

export type WorkspaceSidebarViewModel = ReturnType<typeof useWorkspaceSidebarViewModel>;
