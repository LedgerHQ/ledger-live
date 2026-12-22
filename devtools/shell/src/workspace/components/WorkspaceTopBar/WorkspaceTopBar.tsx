import type { ReactNode } from "react";
import { IconButton, Tooltip, TooltipContent, TooltipTrigger } from "@ledgerhq/lumen-ui-react";
import { SplitIcon } from "../SplitIcon";
import { SettingsPopover } from "../SettingsPopover";
import { StatusPopover } from "../StatusPopover";

type WorkspaceTopBarProps = Readonly<{
  search: ReactNode;
  tabs?: ReactNode;
  isSplitOpen: boolean;
  canSplit: boolean;
  onToggleSplit: () => void;
  settings?: ReactNode;
  status?: WorkspaceStatus;
}>;

/** The host's status indicator, and the details a click on it opens, if any. */
export type WorkspaceStatus = Readonly<{ trigger: ReactNode; details?: ReactNode }>;

/** The bar above the panes: the search, the open tools, the status, the split toggle and the settings. */
export function WorkspaceTopBar({
  search,
  tabs,
  isSplitOpen,
  canSplit,
  onToggleSplit,
  settings,
  status,
}: WorkspaceTopBarProps) {
  const splitLabel = isSplitOpen ? "Close split" : "Open split";

  return (
    <div data-testid="workspace-top-bar" className="flex h-48 shrink-0 items-center gap-16">
      {search}
      {tabs && <div className="flex min-w-0 flex-1 items-center">{tabs}</div>}
      <div className="ml-auto flex shrink-0 items-center gap-12">
        {status && <StatusPopover statusTrigger={status.trigger} status={status.details} />}
        <div className="flex items-center gap-4">
          <Tooltip>
            <TooltipTrigger asChild>
              <IconButton
                appearance={isSplitOpen ? "base" : "transparent"}
                size="sm"
                icon={SplitIcon}
                aria-label={splitLabel}
                aria-pressed={isSplitOpen}
                disabled={!isSplitOpen && !canSplit}
                onClick={onToggleSplit}
                data-testid="workspace-top-bar-split"
              />
            </TooltipTrigger>
            <TooltipContent side="bottom">{splitLabel}</TooltipContent>
          </Tooltip>
          {settings && <SettingsPopover settings={settings} />}
        </div>
      </div>
    </div>
  );
}
