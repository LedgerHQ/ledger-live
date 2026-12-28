import { ToolSearchView } from "./ToolSearchView";
import { useToolSearchViewModel, type ToolSearchProps } from "./useToolSearchViewModel";

/** The search field of the top bar and its results: the recent tools with an empty query, the matching tools otherwise. */
export function ToolSearch(props: ToolSearchProps) {
  return <ToolSearchView {...useToolSearchViewModel(props)} />;
}
