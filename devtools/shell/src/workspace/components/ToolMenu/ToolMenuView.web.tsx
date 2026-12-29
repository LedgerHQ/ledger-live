import {
  Divider,
  IconButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ledgerhq/lumen-ui-react";
import { MenuBurger } from "@ledgerhq/lumen-ui-react/symbols";
import { ToolListItem } from "../ToolListItem";
import type { ToolMenuViewModel } from "./useToolMenuViewModel";

export function ToolMenuView({
  groups,
  focusedToolId,
  otherPaneToolId,
  open,
  setOpen,
  pickTool,
}: Readonly<ToolMenuViewModel>) {
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={props => (
          <IconButton
            {...props}
            appearance="transparent"
            size="sm"
            icon={MenuBurger}
            aria-label="Browse tools"
            data-testid="tool-menu-trigger"
          />
        )}
      />
      <PopoverContent
        side="bottom"
        align="start"
        className="w-[min(320px,calc(100vw-24px))]"
        data-testid="tool-menu"
      >
        <nav aria-label="Tools" className="flex max-h-[70vh] flex-col overflow-y-auto">
          {groups.map((group, index) => (
            <section key={group.key} aria-label={group.title} className="flex flex-col">
              {index > 0 && <Divider className="my-8" />}
              <h3 className="px-12 pt-8 pb-4 body-3-semi-bold text-muted">{group.title}</h3>
              {group.tools.map(tool => (
                <ToolListItem
                  key={tool.id}
                  id={tool.id}
                  label={tool.label}
                  isActive={tool.id === focusedToolId}
                  isOpenInOtherPane={tool.id === otherPaneToolId}
                  onOpen={pickTool}
                />
              ))}
            </section>
          ))}
        </nav>
      </PopoverContent>
    </Popover>
  );
}
