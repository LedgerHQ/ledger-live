import { ToolListItemView } from "./ToolListItemView";
import { useToolListItemViewModel, type ToolListItemProps } from "./useToolListItemViewModel";

/** A tool row of a popover list: a 44px touch target, at full contrast, opened in split with shift when it can. */
export function ToolListItem(props: ToolListItemProps) {
  return <ToolListItemView {...useToolListItemViewModel(props)} />;
}
