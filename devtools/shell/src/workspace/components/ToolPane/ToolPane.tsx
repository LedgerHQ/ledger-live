import { ToolPaneView } from "./ToolPaneView";
import { useToolPaneViewModel, type ToolPaneProps } from "./useToolPaneViewModel";

/** One pane of the workspace: the tool's header with its pin (or close split) button, then the tool. */
export function ToolPane(props: ToolPaneProps) {
  return <ToolPaneView {...useToolPaneViewModel(props)} />;
}
