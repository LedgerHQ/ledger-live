import { useCallback, useState } from "react";
import type { ToolId } from "@devtools/registry";
import type { SidebarGroupEntry } from "../../types";

export type ToolMenuProps = Readonly<{
  groups: readonly SidebarGroupEntry[];
  focusedToolId?: ToolId;
  otherPaneToolId?: ToolId;
  onOpen: (id: ToolId) => void;
}>;

export function useToolMenuViewModel({
  groups,
  focusedToolId,
  otherPaneToolId,
  onOpen,
}: ToolMenuProps) {
  const [open, setOpen] = useState(false);

  const pickTool = useCallback(
    (id: ToolId) => {
      setOpen(false);
      onOpen(id);
    },
    [onOpen],
  );

  return { groups, focusedToolId, otherPaneToolId, open, setOpen, pickTool };
}

export type ToolMenuViewModel = ReturnType<typeof useToolMenuViewModel>;
