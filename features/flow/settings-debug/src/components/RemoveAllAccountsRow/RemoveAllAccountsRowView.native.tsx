import React from "react";
import { Trash } from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsConfirmSheet, SettingsRow } from "@features/flow-settings";
import type { RemoveAllAccountsRowViewProps } from "./RemoveAllAccountsRowView.types";

export function RemoveAllAccountsRowView({ row, confirm }: RemoveAllAccountsRowViewProps) {
  return (
    <>
      <SettingsRow icon={<Trash size={24} color="base" />} {...row} />
      <SettingsConfirmSheet tone="destructive" {...confirm} />
    </>
  );
}
