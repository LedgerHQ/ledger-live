import type { ReactNode } from "react";
import { IconButton, Popover, PopoverContent, PopoverTrigger } from "@ledgerhq/lumen-ui-react";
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
          <IconButton
            {...props}
            appearance="transparent"
            size="sm"
            icon={Settings}
            aria-label="Settings"
            data-testid="settings-popover-trigger"
          />
        )}
      />
      <PopoverContent align="end" data-testid="settings-popover-content">
        {settings}
      </PopoverContent>
    </Popover>
  );
}
