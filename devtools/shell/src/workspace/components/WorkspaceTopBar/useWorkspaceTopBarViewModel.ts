import type { ReactNode } from "react";
import type { WorkspaceVariant } from "../../hooks/useWorkspaceVariant";

/** The host's status indicator, and the details a click on it opens, if any. */
export type WorkspaceStatus = Readonly<{ trigger: ReactNode; details?: ReactNode }>;

export type WorkspaceTopBarProps = Readonly<{
  variant: WorkspaceVariant;
  menu?: ReactNode;
  search: ReactNode;
  tabs?: ReactNode;
  isSplitOpen: boolean;
  canSplit: boolean;
  onToggleSplit: () => void;
  settings?: ReactNode;
  status?: WorkspaceStatus;
}>;

export function useWorkspaceTopBarViewModel({
  variant,
  menu,
  search,
  tabs,
  isSplitOpen,
  canSplit,
  onToggleSplit,
  settings,
  status,
}: WorkspaceTopBarProps) {
  const isSmall = variant === "small";

  return {
    isSmall,
    hasTabsRow: variant !== "large",
    menu,
    search,
    tabs,
    status,
    settings,
    split: {
      label: isSplitOpen ? "Close split" : "Open split",
      isOpen: isSplitOpen,
      isDisabled: !isSplitOpen && !canSplit,
      size: isSmall ? ("md" as const) : ("sm" as const),
      onPress: onToggleSplit,
    },
  };
}

export type WorkspaceTopBarViewModel = ReturnType<typeof useWorkspaceTopBarViewModel>;
