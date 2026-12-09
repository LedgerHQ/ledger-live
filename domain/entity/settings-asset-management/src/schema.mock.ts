import { settingsAssetManagementSchema } from "./schema";
import type { SettingsAssetManagementState } from "./types";

export function mockSettingsAssetManagement(
  overrides: Partial<SettingsAssetManagementState> = {},
): SettingsAssetManagementState {
  return settingsAssetManagementSchema.parse({
    hideEmptyTokenAccounts: false,
    filterTokenOperationsZeroAmount: true,
    hideSmallValueTokenOperations: false,
    blacklistedTokenIds: [],
    currenciesSettings: {},
    doNotAskAgainSkipMemo: false,
    ...overrides,
  });
}
