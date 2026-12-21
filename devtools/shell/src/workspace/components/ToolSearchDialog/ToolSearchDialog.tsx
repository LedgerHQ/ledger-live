import { ToolSearchDialogView } from "./ToolSearchDialogView";
import {
  useToolSearchDialogViewModel,
  type ToolSearchDialogProps,
} from "./useToolSearchDialogViewModel";

/** The ⌘K search dialog: the recent tools with an empty query, the matching tools otherwise. */
export function ToolSearchDialog(props: ToolSearchDialogProps) {
  return <ToolSearchDialogView {...useToolSearchDialogViewModel(props)} />;
}
