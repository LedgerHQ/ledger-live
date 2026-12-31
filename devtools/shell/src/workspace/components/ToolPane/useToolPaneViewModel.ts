import { useMemo } from "react";
import type { Tool } from "@devtools/registry";
import { usePinnedTools } from "../../hooks/usePinnedTools";

export type ToolPaneProps = Readonly<{ tool: Tool; isCompact?: boolean }> &
  (Readonly<{ variant: "main" }> | Readonly<{ variant: "split"; onCloseSplit: () => void }>);

/** The one header button of a pane: pin in the main pane, close in the split pane. */
export type ToolPaneAction =
  | Readonly<{ type: "pin"; label: string; isPinned: boolean; onPress: () => void }>
  | Readonly<{ type: "closeSplit"; label: string; onPress: () => void }>;

export function useToolPaneViewModel(props: ToolPaneProps) {
  const { tool, isCompact = false } = props;
  const { isPinned, togglePin } = usePinnedTools();
  const pinned = isPinned(tool.id);
  const onCloseSplit = props.variant === "split" ? props.onCloseSplit : undefined;

  const action = useMemo<ToolPaneAction>(
    () =>
      onCloseSplit
        ? { type: "closeSplit", label: "Close split", onPress: onCloseSplit }
        : {
            type: "pin",
            label: pinned ? "Unpin tool" : "Pin tool",
            isPinned: pinned,
            onPress: () => togglePin(tool.id),
          },
    [onCloseSplit, pinned, tool.id, togglePin],
  );

  return { tool, action, isCompact };
}

export type ToolPaneViewModel = ReturnType<typeof useToolPaneViewModel>;
