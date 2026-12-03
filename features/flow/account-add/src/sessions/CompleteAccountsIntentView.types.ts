import type { ReactNode } from "react";
import type { ScanAccountsIntentJobState } from "@features/platform-intent-scan-accounts";
import type { AccountCompletionEvent } from "@features/platform-account-discovery/descriptor";

export type CompleteAccountsIntentExtra = {
  readonly lock: ReactNode;
};

export type CompleteAccountsIntentViewProps = {
  readonly jobState: ScanAccountsIntentJobState<AccountCompletionEvent> | undefined;
  readonly extraProps: CompleteAccountsIntentExtra;
  readonly onClose: () => void;
};
