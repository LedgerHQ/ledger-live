export type { WorkspaceLayoutProps } from "./useWorkspaceLayoutViewModel";
import { DevToolsProvider } from "../../context";
import { WorkspaceLayoutView } from "./WorkspaceLayoutView";
import {
  useWorkspaceLayoutViewModel,
  type WorkspaceLayoutProps,
} from "./useWorkspaceLayoutViewModel";

/** The Browser workspace: sidebar, top bar, open tools and their panes, wired to in-memory navigation. */
export function WorkspaceLayout(props: WorkspaceLayoutProps) {
  const viewModel = useWorkspaceLayoutViewModel(props);
  return (
    <DevToolsProvider value={props.config}>
      <WorkspaceLayoutView {...viewModel} />
    </DevToolsProvider>
  );
}
