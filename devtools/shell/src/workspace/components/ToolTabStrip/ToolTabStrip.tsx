import { ToolTabStripView } from "./ToolTabStripView";
import { useToolTabStripViewModel, type ToolTabStripProps } from "./useToolTabStripViewModel";

/** The row of open tools above the panes; nothing when no tool is open. */
export function ToolTabStrip(props: ToolTabStripProps) {
  const viewModel = useToolTabStripViewModel(props);
  if (viewModel.segments.length === 0) return null;
  return <ToolTabStripView {...viewModel} />;
}
