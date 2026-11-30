import { AccountAssetBalanceSchema, type AccountAssetBalance } from "./schema";

type AccountBalancePoolInput = {
  value: string;
  locked?: string;
  pool?: string;
  private?: boolean;
};

type AccountAssetBalanceInput = {
  assetId: string;
  balance: string;
  spendableBalance: string;
  pools?: AccountBalancePoolInput[];
};

export function mockAccountAssetBalance(
  overrides?: Partial<AccountAssetBalanceInput>,
): AccountAssetBalance {
  return AccountAssetBalanceSchema.parse({
    assetId: "ethereum",
    balance: "10",
    spendableBalance: "10",
    ...overrides,
  });
}
