import { SideBarItem } from "@ledgerhq/lumen-ui-react";
import { useId } from "react";
import type { ToolId } from "@devtools/registry";
import type { SidebarTool } from "../../types";
import { groupIcon } from "../../utils/sidebarGroups";
import { SidebarToolItem } from "../SidebarToolItem/SidebarToolItem";

type SidebarGroupProps = Readonly<{
  groupKey: string;
  title: string;
  tools: readonly SidebarTool[];
  isExpanded: boolean;
  onToggle: () => void;
  focusedToolId?: ToolId;
  otherPaneToolId?: ToolId;
  onOpen: (id: ToolId) => void;
  onOpenInSplit: (id: ToolId) => void;
}>;

/** The group's `SideBarItem`, valued by the group key, then its tools as nested rows when expanded. */
export function SidebarGroup({
  groupKey,
  title,
  tools,
  isExpanded,
  onToggle,
  focusedToolId,
  otherPaneToolId,
  onOpen,
  onOpenInSplit,
}: SidebarGroupProps) {
  const listId = useId();
  const Icon = groupIcon(groupKey);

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
