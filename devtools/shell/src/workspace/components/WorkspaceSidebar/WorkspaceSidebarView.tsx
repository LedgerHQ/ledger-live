import {
  SideBar,
  SideBarCollapseToggle,
  SideBarLeading,
  SideBarTrailing,
} from "@ledgerhq/lumen-ui-react";
import { SidebarGroup } from "../SidebarGroup/SidebarGroup";
import type { WorkspaceSidebarViewModel } from "./useWorkspaceSidebarViewModel";

export function WorkspaceSidebarView({
  navRef,
  groups,
  active,
  collapsed,
  setCollapsed,
  isGroupExpanded,
  pressGroup,
  focusedToolId,
  otherPaneToolId,
  onOpen,
  onOpenInSplit,
}: WorkspaceSidebarViewModel) {
  return (
    <SideBar
      ref={navRef}
      active={active}
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      data-testid="workspace-sidebar"
    >
      <SideBarLeading className="-mx-16 -my-2 overflow-y-auto py-2 ps-16 pe-6 scrollbar-custom scrollbar-gutter-stable">
        {groups.map(group => (
          <SidebarGroup
            key={group.key}
            groupKey={group.key}
            title={group.title}
            tools={group.tools}
            isExpanded={isGroupExpanded(group.key)}
            onToggle={() => pressGroup(group.key)}
            focusedToolId={focusedToolId}
            otherPaneToolId={otherPaneToolId}
            onOpen={onOpen}
            onOpenInSplit={onOpenInSplit}
          />
        ))}
      </SideBarLeading>
      <SideBarTrailing>
        <SideBarCollapseToggle />
      </SideBarTrailing>
    </SideBar>
  );
}
