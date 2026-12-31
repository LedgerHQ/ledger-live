import { ToolTabSegmentView } from "./ToolTabSegmentView";
import { useToolTabSegmentViewModel, type ToolTabSegmentProps } from "./useToolTabSegmentViewModel";

/**
 * One open tool in the strip. It takes the tool id as `value`, the prop Lumen reads on each child
 * of its segmented control to find the selected one.
 */
export function ToolTabSegment(props: ToolTabSegmentProps) {
  return <ToolTabSegmentView {...useToolTabSegmentViewModel(props)} />;
}
