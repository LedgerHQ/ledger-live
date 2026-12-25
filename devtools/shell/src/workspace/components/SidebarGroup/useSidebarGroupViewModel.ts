import { useCallback, useId, useState } from "react";
import type { ToolId } from "@devtools/registry";
import type { SidebarTool } from "../../types";
import { groupIcon } from "../../utils/sidebarGroups";

export type SidebarGroupProps = Readonly<{
  groupKey: string;
  title: string;
  tools: readonly SidebarTool[];
  isRail?: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  focusedToolId?: ToolId;
  otherPaneToolId?: ToolId;
  onOpen: (id: ToolId) => void;
  onOpenInSplit: (id: ToolId) => void;
}>;

export function useSidebarGroupViewModel({
  groupKey,
  title,
  tools,
  isRail = false,
  isExpanded,
  onToggle,
  focusedToolId,
  otherPaneToolId,
  onOpen,
  onOpenInSplit,
}: SidebarGroupProps) {
  const listId = useId();
  const [isRailMenuOpen, setRailMenuOpen] = useState(false);

  const openFromRailMenu = useCallback(
    (id: ToolId) => {
      setRailMenuOpen(false);
      onOpen(id);
    },
    [onOpen],
  );
  const openInSplitFromRailMenu = useCallback(
    (id: ToolId) => {
      setRailMenuOpen(false);
      onOpenInSplit(id);
    },
    [onOpenInSplit],
  );

  return {
    groupKey,
    title,
    tools,
    Icon: groupIcon(groupKey),
    listId,
    isRail,
    isExpanded,
    onToggle,
    focusedToolId,
    otherPaneToolId,
    onOpen,
    onOpenInSplit,
    isRailMenuOpen,
    setRailMenuOpen,
    openFromRailMenu,
    openInSplitFromRailMenu,
  };
}

export type SidebarGroupViewModel = ReturnType<typeof useSidebarGroupViewModel>;
