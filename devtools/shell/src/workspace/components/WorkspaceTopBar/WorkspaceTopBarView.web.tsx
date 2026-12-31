import { cn } from "@ledgerhq/lumen-design-core/cn";
import { IconButton, Tooltip, TooltipContent, TooltipTrigger } from "@ledgerhq/lumen-ui-react";
import { SettingsPopover } from "../SettingsPopover";
import { SplitIcon } from "../SplitIcon";
import { StatusPopover } from "../StatusPopover";
import type { WorkspaceTopBarViewModel } from "./useWorkspaceTopBarViewModel";

export function WorkspaceTopBarView({
  isSmall,
  hasTabsRow,
  menu,
  search,
  tabs,
  status,
  settings,
  split,
}: Readonly<WorkspaceTopBarViewModel>) {
  const actions = (
    <div className="ml-auto flex shrink-0 items-center gap-12">
      {status && <StatusPopover statusTrigger={status.trigger} status={status.details} />}
      <div className="flex items-center gap-4">
        <Tooltip>
          <TooltipTrigger
            render={
              <IconButton
                appearance={split.isOpen ? "base" : "transparent"}
                size={split.size}
                icon={SplitIcon}
                aria-label={split.label}
                aria-pressed={split.isOpen}
                disabled={split.isDisabled}
                onClick={split.onPress}
                data-testid="workspace-top-bar-split"
              />
            }
          />
          <TooltipContent side="bottom">{split.label}</TooltipContent>
        </Tooltip>
        {settings && <SettingsPopover settings={settings} />}
      </div>
    </div>
  );

  const tabsRow = tabs && (
    <div className={cn("flex min-w-0 items-center", hasTabsRow ? "basis-full" : "flex-1")}>
      {tabs}
    </div>
  );

  return (
    <div
      data-testid="workspace-top-bar"
      className={cn(
        "flex min-h-48 shrink-0 flex-wrap items-center gap-y-8",
        isSmall ? "gap-x-8" : "gap-x-16",
      )}
    >
      {menu && <div className="flex shrink-0">{menu}</div>}
      <div className={cn("flex min-w-0", isSmall ? "min-w-[160px] flex-1" : "shrink")}>
        {search}
      </div>
      {hasTabsRow ? (
        <>
          {actions}
          {tabsRow}
        </>
      ) : (
        <>
          {tabsRow}
          {actions}
        </>
      )}
    </div>
  );
}
