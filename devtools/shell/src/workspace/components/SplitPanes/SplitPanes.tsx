import { SplitPanesView } from "./SplitPanesView";
import { useSplitPanesViewModel, type SplitPanesProps } from "./useSplitPanesViewModel";

/** The area under the tabs: the main pane full width, or beside the split pane sharing it 50/50, stacked on narrow viewports. */
export function SplitPanes(props: SplitPanesProps) {
  return <SplitPanesView {...useSplitPanesViewModel(props)} />;
}
