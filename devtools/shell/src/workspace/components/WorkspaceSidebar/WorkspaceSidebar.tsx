import {
  useWorkspaceSidebarViewModel,
  type WorkspaceSidebarProps,
} from "./useWorkspaceSidebarViewModel";
import { WorkspaceSidebarView } from "./WorkspaceSidebarView";

export function WorkspaceSidebar(props: WorkspaceSidebarProps) {
  return <WorkspaceSidebarView {...useWorkspaceSidebarViewModel(props)} />;
}
