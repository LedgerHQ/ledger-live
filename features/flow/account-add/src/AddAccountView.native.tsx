import React from "react";
import { ScrollView } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { AddAccountActions } from "./AddAccountActions";
import { AddAccountHeader } from "./AddAccountHeader";
import { AddAccountItem } from "./AddAccountItem";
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
    <Box lx={{ flex: 1 }} testID="add-account-selection">
      <AddAccountHeader title={title} notice={notice} />
      <ScrollView style={{ flex: 1 }} testID="add-account-rows">
        <Box lx={{ paddingHorizontal: "s16" }}>
          {rows.map(row => (
            <AddAccountItem key={row.accountUUID} row={row} onToggle={onToggle} />
          ))}
        </Box>
      </ScrollView>
      <AddAccountActions
        continueLabel={continueLabel}
        rescanLabel={rescanLabel}
        backLabel={backLabel}
        canContinue={canContinue}
        busy={busy}
        onContinue={onContinue}
        onRescan={onRescan}
        onBack={onBack}
      />
    </Box>
  );
}
