import React from "react";
import {
  Box,
  Button,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
} from "@ledgerhq/lumen-ui-rnative";
import type { AddAccountViewProps } from "./AddAccountView.types";

export function AddAccountView({
  visible,
  title,
  rows,
  notice,
  continueLabel,
  rescanLabel,
  backLabel,
  canContinue,
  busy,
  onToggle,
  onContinue,
  onRescan,
  onBack,
}: AddAccountViewProps) {
  if (!visible) return null;
  return (
    <Box testID="add-account-selection">
      <ListItemTitle>{title}</ListItemTitle>
      {notice ? <ListItemDescription>{notice}</ListItemDescription> : null}
      {rows.map(row => (
        <ListItem
          key={row.accountUUID}
          onPress={() => onToggle(row.accountUUID)}
          testID={`add-account-row-${row.accountUUID}`}
        >
          <ListItemLeading>
            <ListItemContent>
              <ListItemTitle>{row.title}</ListItemTitle>
              <ListItemDescription>{row.detail}</ListItemDescription>
            </ListItemContent>
          </ListItemLeading>
        </ListItem>
      ))}
      <Button onPress={onContinue} disabled={!canContinue || busy} testID="add-account-continue">
        {continueLabel}
      </Button>
      <Button appearance="gray" onPress={onRescan} disabled={busy} testID="add-account-rescan">
        {rescanLabel}
      </Button>
      <Button appearance="gray" onPress={onBack} disabled={busy} testID="add-account-back">
        {backLabel}
      </Button>
    </Box>
  );
}
