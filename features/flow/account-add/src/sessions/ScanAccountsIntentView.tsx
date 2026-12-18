import React from "react";
import type { ScanAccountsIntentJobState } from "@features/platform-intent-scan-accounts";
import type { ScannedAccount } from "@features/platform-account-discovery";
import { ScanAccountsIntentBody } from "./ScanAccountsIntentBody";
import type { ScanAccountsIntentExtra } from "./ScanAccountsIntentView.types";
import { useScanAccountsIntentViewModel } from "./useScanAccountsIntentViewModel";

type Props = {
  readonly jobState: ScanAccountsIntentJobState<ScannedAccount> | undefined;
  readonly extraProps: ScanAccountsIntentExtra;
};

export function ScanAccountsIntentView(props: Props) {
  return <ScanAccountsIntentBody {...useScanAccountsIntentViewModel(props)} />;
}
