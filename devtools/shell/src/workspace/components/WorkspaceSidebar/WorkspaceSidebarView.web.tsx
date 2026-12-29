import {
  SideBar,
  SideBarCollapseToggle,
  SideBarLeading,
  SideBarTrailing,
} from "@ledgerhq/lumen-ui-react";
import { cn } from "@ledgerhq/lumen-design-core/cn";
import { AnimatedLogo } from "@shared/ui-animated-logo/web";
import { SidebarGroup } from "../SidebarGroup/SidebarGroup";
import type { WorkspaceSidebarViewModel } from "./useWorkspaceSidebarViewModel";

export function WorkspaceSidebarView({
  navRef,
  isRail,
  groups,
  theme,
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
    <div className="flex h-full flex-col gap-24">
      <div
        className={cn(
          "flex h-48 w-0 shrink-0 items-center justify-center self-center overflow-visible transition-transform duration-300",
          collapsed && "translate-x-2",
        )}
      >
        <AnimatedLogo collapsed={collapsed} theme={theme} />
      </div>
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
              isRail={isRail}
              isExpanded={isGroupExpanded(group.key)}
              onToggle={() => pressGroup(group.key)}
              focusedToolId={focusedToolId}
              otherPaneToolId={otherPaneToolId}
              onOpen={onOpen}
              onOpenInSplit={onOpenInSplit}
            />
          ))}
        </SideBarLeading>
        <SideBarTrailing>{!isRail && <SideBarCollapseToggle />}</SideBarTrailing>
      </SideBar>
    </div>
  );
}
