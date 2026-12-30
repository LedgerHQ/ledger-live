import type { ReactNode } from "react";
import type { WorkspaceVariant } from "../../hooks/useWorkspaceVariant";

/** A pane and the id that keeps its state while it moves between the slots. */
export type SplitPane = Readonly<{ id: string; node: ReactNode }>;

export type SplitPanesProps = Readonly<{
  /** The first pane is the main one, the second, if any, the split one. */
  panes: readonly SplitPane[];
  variant: WorkspaceVariant;
}>;

/** Panes beside each other need the large variant, they stack otherwise. */
export type SplitPanesLayout = "single" | "side-by-side" | "stacked";

export function useSplitPanesViewModel({ panes, variant }: SplitPanesProps) {
  let layout: SplitPanesLayout = "single";
  if (panes.length > 1) layout = variant === "large" ? "side-by-side" : "stacked";
  return { panes, layout };
}

export type SplitPanesViewModel = ReturnType<typeof useSplitPanesViewModel>;
