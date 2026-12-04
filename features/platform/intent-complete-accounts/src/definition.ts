import {
  createScanAccountsIntentDefinition,
  type ScanAccountsIntentDefinition,
} from "@features/platform-intent-scan-accounts";

export function createCompleteAccountsIntentDefinition<Item>(): ScanAccountsIntentDefinition<Item> {
  return {
    ...createScanAccountsIntentDefinition<Item>(),
    label: "Complete accounts",
  };
}
