import { ToolMenuView } from "./ToolMenuView";
import { useToolMenuViewModel, type ToolMenuProps } from "./useToolMenuViewModel";

/** The tool list for narrow viewports, where the sidebar is hidden: every group and its tools in a popover. */
export function ToolMenu(props: ToolMenuProps) {
  return <ToolMenuView {...useToolMenuViewModel(props)} />;
}
