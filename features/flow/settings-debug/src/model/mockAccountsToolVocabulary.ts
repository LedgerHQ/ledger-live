export const MOCK_ACCOUNTS_PRESETS = ["random", "empty", "stablecoins", "stocks"] as const;

/** A one-click generation of the mock accounts tool. */
export type MockAccountsPreset = (typeof MOCK_ACCOUNTS_PRESETS)[number];

export const RANDOM_MOCK_ACCOUNTS_COUNT = 10;

export type MockAccountsCurrency = Readonly<{ id: string; name: string; ticker: string }>;

/** What the app generates. Every generation replaces the accounts of the wallet. */
export type MockAccountsRequest =
  | Readonly<{ kind: "custom"; currencyIds: readonly string[]; tokenIds: readonly string[] }>
  | Readonly<{ kind: "random"; count: number }>
  | Readonly<{ kind: "empty" }>
  | Readonly<{ kind: "stablecoins" }>
  | Readonly<{ kind: "stocks" }>;
