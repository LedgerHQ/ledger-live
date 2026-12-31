import {
  Button,
  Menu,
  MenuContent,
  MenuGroup,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@ledgerhq/lumen-ui-react";
import { ChevronDown, FilterSort } from "@ledgerhq/lumen-ui-react/symbols";
import type { SortOption, SortOptionKey } from "./types";

export interface SortMenuProps {
  readonly label: string;
  readonly value: SortOptionKey;
  readonly options: readonly SortOption[];
  readonly onChange: (value: string) => void;
}

export function SortMenu({ label, value, options, onChange }: SortMenuProps) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <Button appearance="gray" size="sm" icon={FilterSort}>
            <span className="flex items-center gap-4">
              {label}
              <ChevronDown size={16} />
            </span>
          </Button>
        }
      />
      <MenuContent align="end">
        <MenuGroup>
          <MenuLabel>Sort by</MenuLabel>
          <MenuRadioGroup value={value} onValueChange={onChange}>
            {options.map(option => (
              <MenuRadioItem key={option.key} value={option.key} closeOnClick>
                {option.label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}
