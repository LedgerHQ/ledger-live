import React from "react";
import type { SkipLedgerSyncDialogProps } from "./types";
import { SkipLedgerSyncDialogView } from "./SkipLedgerSyncDialogView";
import { useSkipLedgerSyncDialogViewModel } from "./useSkipLedgerSyncDialogViewModel";

export { skipLedgerSyncDialogTestIds } from "./SkipLedgerSyncDialogView";

export function SkipLedgerSyncDialog(props: SkipLedgerSyncDialogProps) {
  return <SkipLedgerSyncDialogView {...useSkipLedgerSyncDialogViewModel(props)} />;
}

export function renderSkipLedgerSync(props: SkipLedgerSyncDialogProps) {
  return <SkipLedgerSyncDialog {...props} />;
}
