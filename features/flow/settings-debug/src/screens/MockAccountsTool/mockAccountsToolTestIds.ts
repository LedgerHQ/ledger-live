import type { MockAccountsPreset } from "../../model/mockAccountsToolVocabulary";

export const MOCK_ACCOUNTS_TOOL_TEST_IDS = {
  screen: "settings-debug-mock-accounts",
  currencies: "settings-debug-mock-accounts-currencies",
  tokenIds: "settings-debug-mock-accounts-token-ids",
  preset: (preset: MockAccountsPreset) => `settings-debug-mock-accounts-preset-${preset}`,
  picker: "settings-debug-mock-accounts-picker",
  pickerSearch: "settings-debug-mock-accounts-picker-search",
  pickerCurrency: (currencyId: string) => `settings-debug-mock-accounts-currency-${currencyId}`,
  pickerDone: "settings-debug-mock-accounts-picker-done",
  confirm: "settings-debug-mock-accounts-confirm",
  confirmGenerate: "settings-debug-mock-accounts-confirm-generate",
  confirmCancel: "settings-debug-mock-accounts-confirm-cancel",
  result: "settings-debug-mock-accounts-result",
} as const;
