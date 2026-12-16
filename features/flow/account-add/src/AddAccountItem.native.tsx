import React from "react";
import {
  Checkbox,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
} from "@ledgerhq/lumen-ui-rnative";
import type { AddAccountRow, AddAccountViewProps } from "./AddAccountView.types";

type AddAccountItemProps = Readonly<{
  row: AddAccountRow;
  onToggle: AddAccountViewProps["onToggle"];
}>;

export function AddAccountItem({ row, onToggle }: AddAccountItemProps) {
  return (
    <ListItem
      accessibilityRole="checkbox"
      accessibilityState={{ checked: row.selected }}
      onPress={() => onToggle(row.accountUUID)}
      lx={{ marginHorizontal: "-s8" }}
      testID={`add-account-row-${row.accountUUID}`}
    >
      <ListItemLeading>
        <ListItemContent>
          <ListItemTitle>{row.title}</ListItemTitle>
          <ListItemDescription>{row.detail}</ListItemDescription>
        </ListItemContent>
      </ListItemLeading>
      <ListItemTrailing>
        <Checkbox
          checked={row.selected}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      </ListItemTrailing>
    </ListItem>
  );
}
