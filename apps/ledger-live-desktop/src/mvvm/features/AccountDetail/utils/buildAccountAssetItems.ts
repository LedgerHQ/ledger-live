import type BigNumber from "bignumber.js";
import type { Currency } from "@domain/entity-currency";
import type { AssetTableItem } from "@features/platform-assets-table";
import type { AccountAsset } from "../hooks/useAccountHeldAssets";

type Options = Readonly<{
  nativeAssetId: string;
  hideEmptyTokenAccounts: boolean;
  calculateCountervalue: (currency: Currency, value: BigNumber) => BigNumber | null | undefined;
  trendSourcesOf: (assetId: string) => readonly unknown[];
}>;

export function buildAccountAssetItems(
  assets: readonly AccountAsset[],
  { nativeAssetId, hideEmptyTokenAccounts, calculateCountervalue, trendSourcesOf }: Options,
): AssetTableItem[] {
  const items = assets
    .filter(
      ({ account }) =>
        account.assetId === nativeAssetId || !hideEmptyTokenAccounts || !account.balance.isZero(),
    )
    .map(({ currency, account }) => ({
      currency,
      balance: account.balance.toNumber(),
      value: calculateCountervalue(currency, account.balance)?.toNumber() ?? 0,
      accounts: trendSourcesOf(account.assetId),
      isPlaceholder: false,
    }));

  const totalValue = items.reduce((sum, { value }) => sum + value, 0);

  return items
    .map(item => ({ ...item, distribution: totalValue > 0 ? item.value / totalValue : 0 }))
    .sort((a, b) => b.value - a.value);
}
