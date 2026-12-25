import React from "react";
import type { ScanAccountsIntentJobState } from "@features/platform-intent-scan-accounts";
import type { ScannedAccount } from "@features/platform-account-discovery";
import type { ScanAccountsIntentExtra } from "./ScanAccountsIntentView.types";
import { useScanAccountsIntentViewModel } from "./useScanAccountsIntentViewModel";

type Props = {
  readonly jobState: ScanAccountsIntentJobState<ScannedAccount> | undefined;
  readonly extraProps: ScanAccountsIntentExtra;
};

export function ScanAccountsIntentView(props: Props) {
  const { pendingGate } = useScanAccountsIntentViewModel(props);
  if (!pendingGate) return null;
  return <pendingGate.Component onAllow={pendingGate.onAllow} onCancel={pendingGate.onCancel} />;
}
