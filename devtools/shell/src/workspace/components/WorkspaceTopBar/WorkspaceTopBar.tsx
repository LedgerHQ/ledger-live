import type { ReactNode } from "react";
import {
  Button,
  IconButton,
  Tag,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ledgerhq/lumen-ui-react";
import { Search, Windows } from "@ledgerhq/lumen-ui-react/symbols";
import { SettingsPopover } from "../SettingsPopover";

type WorkspaceTopBarProps = Readonly<{
  onSearch: () => void;
  isSplitOpen: boolean;
  canSplit: boolean;
  onToggleSplit: () => void;
  settings: ReactNode;
}>;

const SEARCH_LABEL = "Search tools";

/** The bar above the tabs: the search trigger, the split toggle and the settings. */
export function WorkspaceTopBar({
  onSearch,
  isSplitOpen,
  canSplit,
  onToggleSplit,
  settings,
}: WorkspaceTopBarProps) {
  const splitLabel = isSplitOpen ? "Close split" : "Open split";

  return (
    <div data-testid="workspace-top-bar" className="flex items-center gap-8 px-16 py-8">
      <Button
        appearance="gray"
        size="md"
        icon={Search}
        onClick={onSearch}
        data-testid="workspace-top-bar-search"
      >
        {SEARCH_LABEL}
        <Tag label="⌘K" size="sm" appearance="gray" />
      </Button>
      <div className="ml-auto flex items-center gap-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <IconButton
              appearance="transparent"
              size="md"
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
