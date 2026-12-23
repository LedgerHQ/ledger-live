import { WorkspaceTopBarView } from "./WorkspaceTopBarView";
import {
  useWorkspaceTopBarViewModel,
  type WorkspaceTopBarProps,
} from "./useWorkspaceTopBarViewModel";

export type { WorkspaceStatus } from "./useWorkspaceTopBarViewModel";

/** The bar above the panes: the search, the open tools, the status, the split toggle and the settings. */
export function WorkspaceTopBar(props: WorkspaceTopBarProps) {
  return <WorkspaceTopBarView {...useWorkspaceTopBarViewModel(props)} />;
}
