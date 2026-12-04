import React, { useState } from "react";
import { Box, Button, IconButton, MenuList, MenuListItem } from "@ledgerhq/lumen-ui-rnative";
import { MoreHorizontal } from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsSheet } from "../../../SettingsSheet/SettingsSheet";
import type { SettingsRowMenuItem } from "../../SettingsRow.types";
import type { SettingsRowActionsProps } from "./SettingsRowActions.types";

export function SettingsRowActions({
  buttons,
  menu,
  rowTitle,
  disabled,
  testID,
}: SettingsRowActionsProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const onSelectItem = (item: SettingsRowMenuItem) => {
    setIsMenuOpen(false);
    item.onSelect();
  };

  return (
    <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
      {buttons.map(button => (
        <Button
          key={button.label}
          appearance={button.appearance ?? "gray"}
          size="sm"
          onPress={button.onSelect}
          disabled={disabled}
          testID={button.testID}
        >
          {button.label}
        </Button>
      ))}
      {menu ? (
        <>
          <IconButton
            appearance="gray"
            size="sm"
            icon={MoreHorizontal}
            accessibilityLabel={menu.label}
            onPress={() => setIsMenuOpen(true)}
            disabled={disabled}
            testID={testID && `${testID}-menu`}
          />
          <SettingsSheet
            isOpen={isMenuOpen}
            title={rowTitle}
            onClose={() => setIsMenuOpen(false)}
            testID={testID && `${testID}-menu-sheet`}
          >
            <MenuList>
              {menu.items.map(item => (
                <MenuListItem
                  key={item.label}
                  label={item.label}
                  appearance={item.appearance}
                  onPress={() => onSelectItem(item)}
                  testID={item.testID}
                />
              ))}
            </MenuList>
          </SettingsSheet>
        </>
      ) : null}
    </Box>
  );
}
