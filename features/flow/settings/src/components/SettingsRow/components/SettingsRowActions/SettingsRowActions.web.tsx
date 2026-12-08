import React from "react";
import {
  Button,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@ledgerhq/lumen-ui-react";
import { MoreHorizontal } from "@ledgerhq/lumen-ui-react/symbols";
import type { SettingsRowActionsProps } from "./SettingsRowActions.types";

export function SettingsRowActions({ buttons, menu, disabled, testID }: SettingsRowActionsProps) {
  return (
    <div className="flex items-center gap-8">
      {buttons.map(button => (
        <Button
          key={button.label}
          appearance={button.appearance ?? "gray"}
          size="sm"
          onClick={button.onSelect}
          disabled={disabled}
          data-testid={button.testID}
        >
          {button.label}
        </Button>
      ))}
      {menu ? (
        <Menu>
          <MenuTrigger
            render={
              <IconButton
                appearance="gray"
                size="sm"
                icon={MoreHorizontal}
                aria-label={menu.label}
                disabled={disabled}
                data-testid={testID && `${testID}-menu`}
              />
            }
          />
          <MenuContent side="bottom" align="end">
            {menu.items.map(item => (
              <MenuItem
                key={item.label}
                appearance={item.appearance}
                onClick={item.onSelect}
                data-testid={item.testID}
              >
                {item.label}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
      ) : null}
    </div>
  );
}
