import { Popover, PopoverContent, PopoverTrigger, SideBarItem } from "@ledgerhq/lumen-ui-react";
import { SidebarToolItem } from "../SidebarToolItem/SidebarToolItem";
import { ToolListItem } from "../ToolListItem";
import type { SidebarGroupViewModel } from "./useSidebarGroupViewModel";

export function SidebarGroupView({
  groupKey,
  title,
  tools,
  Icon,
  listId,
  isRail,
  isExpanded,
  onToggle,
  focusedToolId,
  otherPaneToolId,
  onOpen,
  onOpenInSplit,
  isRailMenuOpen,
  setRailMenuOpen,
  openFromRailMenu,
  openInSplitFromRailMenu,
}: Readonly<SidebarGroupViewModel>) {
  if (isRail) {
    return (
      <Popover open={isRailMenuOpen} onOpenChange={setRailMenuOpen}>
        <PopoverTrigger
          render={props => (
            <SideBarItem {...props} value={groupKey} icon={Icon} activeIcon={Icon} label={title} />
          )}
        />
        <PopoverContent side="right" align="start" data-testid={`sidebar-rail-menu-${groupKey}`}>
          <div className="flex min-w-[240px] flex-col">
            <h3 className="px-12 pt-8 pb-4 body-3-semi-bold text-muted">{title}</h3>
            {tools.map(tool => (
              <ToolListItem
                key={tool.id}
                id={tool.id}
                label={tool.label}
                isActive={tool.id === focusedToolId}
                isOpenInOtherPane={tool.id === otherPaneToolId}
                onOpen={openFromRailMenu}
                onOpenInSplit={openInSplitFromRailMenu}
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <SideBarItem
        value={groupKey}
        icon={Icon}
        activeIcon={Icon}
        label={title}
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? listId : undefined}
        onClick={onToggle}
      />
      {isExpanded && (
        <div
          id={listId}
          className="ms-20 flex flex-col gap-2 border-s border-muted-subtle py-2 ps-8"
        >
          {tools.map(tool => (
            <SidebarToolItem
              key={tool.id}
              id={tool.id}
              label={tool.label}
              isActive={tool.id === focusedToolId}
              isOpenInOtherPane={tool.id === otherPaneToolId}
              onOpen={onOpen}
              onOpenInSplit={onOpenInSplit}
            />
          ))}
        </div>
      )}
    </div>
  );
}
