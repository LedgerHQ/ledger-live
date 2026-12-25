import React from "react";
import { Checkbox, ListItem, ListItemTrailing } from "@ledgerhq/lumen-ui-rnative";
import { ADD_ACCOUNT_CARD, AddAccountAmounts, AddAccountSummary } from "./AddAccountRowContent";
import type {
  AddAccountNetworkIcon,
  AddAccountRow,
  AddAccountViewProps,
} from "./AddAccountView.types";

type AddAccountItemProps = Readonly<{
  row: AddAccountRow;
  networkIcon: AddAccountNetworkIcon;
  onToggle: AddAccountViewProps["onToggle"];
}>;

export function AddAccountItem({ row, networkIcon, onToggle }: AddAccountItemProps) {
  return (
    <ListItem
      accessibilityRole="checkbox"
      accessibilityState={{ checked: row.selected }}
      onPress={() => onToggle(row.accountUUID)}
      lx={ADD_ACCOUNT_CARD}
      testID={`add-account-row-${row.accountUUID}`}
    >
      <AddAccountSummary row={row} networkIcon={networkIcon} />
      <ListItemTrailing lx={{ flexDirection: "row", gap: "s12" }}>
        <AddAccountAmounts row={row} />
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
