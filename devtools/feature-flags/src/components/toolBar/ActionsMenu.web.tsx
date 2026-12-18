import { IconButton, Menu, MenuContent, MenuItem, MenuTrigger } from "@ledgerhq/lumen-ui-react";
import { MoreHorizontal } from "@ledgerhq/lumen-ui-react/symbols";

export interface ActionsMenuProps {
  readonly onExport: () => void;
  readonly onImport: () => void;
  readonly onClearAll: () => void;
}

export function ActionsMenu({ onExport, onImport, onClearAll }: ActionsMenuProps) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <IconButton aria-label="Actions" size="sm" appearance="gray" icon={MoreHorizontal} />
        }
      />
      <MenuContent align="end">
        <MenuItem onClick={onExport}>Export flags</MenuItem>
        <MenuItem onClick={onImport}>Import flags</MenuItem>
        <MenuItem onClick={onClearAll}>Reset all overrides</MenuItem>
      </MenuContent>
    </Menu>
  );
}
