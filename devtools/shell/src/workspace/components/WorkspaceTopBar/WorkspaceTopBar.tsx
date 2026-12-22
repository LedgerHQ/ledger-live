import type { ReactNode } from "react";
import { IconButton, Tooltip, TooltipContent, TooltipTrigger } from "@ledgerhq/lumen-ui-react";
import { Windows } from "@ledgerhq/lumen-ui-react/symbols";
import { SettingsPopover } from "../SettingsPopover";

type WorkspaceTopBarProps = Readonly<{
  search: ReactNode;
  isSplitOpen: boolean;
  canSplit: boolean;
  onToggleSplit: () => void;
  settings: ReactNode;
}>;

/** The bar above the tabs: the search trigger, the split toggle and the settings. */
export function WorkspaceTopBar({
  search,
  isSplitOpen,
  canSplit,
  onToggleSplit,
  settings,
}: WorkspaceTopBarProps) {
  const splitLabel = isSplitOpen ? "Close split" : "Open split";

  return (
    <div data-testid="workspace-top-bar" className="flex items-center gap-8 px-16 py-8">
      {search}
      <div className="ml-auto flex items-center gap-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <IconButton
              appearance="transparent"
              size="sm"
              icon={Windows}
              aria-label={splitLabel}
              aria-pressed={isSplitOpen}
              disabled={!isSplitOpen && !canSplit}
              onClick={onToggleSplit}
              data-testid="workspace-top-bar-split"
            />
          </TooltipTrigger>
          <TooltipContent side="bottom">{splitLabel}</TooltipContent>
        </Tooltip>
        <SettingsPopover settings={settings} />
      </div>
    </div>
  );
}
