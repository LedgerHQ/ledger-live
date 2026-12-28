import React from "react";
import { Checkbox, ListItem, ListItemTrailing } from "@ledgerhq/lumen-ui-rnative";
import { AddAccountEditNameSwipe } from "./AddAccountEditNameSwipe";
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
  onEditName: AddAccountViewProps["onEditName"];
  showSwipeHint?: boolean;
  onSwipeStart?: () => void;
}>;

export function AddAccountItem({
  row,
  networkIcon,
  onToggle,
  onEditName,
  showSwipeHint,
  onSwipeStart,
}: AddAccountItemProps) {
  const item = (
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
  if (!onEditName) return item;
  return (
    <AddAccountEditNameSwipe
      testID={`add-account-edit-name-${row.accountUUID}`}
      showHint={showSwipeHint}
      onSwipeStart={onSwipeStart}
      onEditName={() => onEditName(row.accountUUID)}
    >
      {item}
    </AddAccountEditNameSwipe>
  );
}
