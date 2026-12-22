import type { ReactNode } from "react";
import {
  IconButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ledgerhq/lumen-ui-react";
import { Settings } from "@ledgerhq/lumen-ui-react/symbols";

type SettingsPopoverProps = Readonly<{
  settings: ReactNode;
}>;

/** The popover of the top bar settings button: the shell draws the frame, the host fills it. */
export function SettingsPopover({ settings }: SettingsPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger
        render={props => (
          <Tooltip>
            <TooltipTrigger asChild>
              <IconButton
                {...props}
                appearance="transparent"
                size="sm"
                icon={Settings}
                aria-label="Settings"
                data-testid="settings-popover-trigger"
              />
            </TooltipTrigger>
            <TooltipContent side="bottom">Settings</TooltipContent>
          </Tooltip>
        )}
      />
      <PopoverContent align="end" data-testid="settings-popover-content">
        {settings}
      </PopoverContent>
    </Popover>
  );
}
