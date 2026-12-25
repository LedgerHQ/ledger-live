import { SidebarGroupView } from "./SidebarGroupView";
import { useSidebarGroupViewModel, type SidebarGroupProps } from "./useSidebarGroupViewModel";

/** The group's `SideBarItem`, valued by the group key, then its tools as nested rows when expanded, or in a popover on the rail. */
export function SidebarGroup(props: SidebarGroupProps) {
  return <SidebarGroupView {...useSidebarGroupViewModel(props)} />;
}
