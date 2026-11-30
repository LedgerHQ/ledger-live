import { useMemo } from "react";
import BigNumber from "bignumber.js";
import type { AccountUUID } from "@domain/entity-account";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { useCurrenciesByIds } from "@features/platform-currencies";
import type { HeldAsset } from "@features/platform-quick-actions";
import { useSelector } from "LLD/hooks/redux";
import { blacklistedTokenIdsSelector } from "~/renderer/reducers/settings";
import { useAccountBalances } from "./useAccountReads";

export type AssetPosition = Readonly<{
  assetId: string;
  balance: BigNumber;
  spendableBalance: BigNumber;
}>;

export type AccountAsset = HeldAsset<CryptoOrTokenCurrency, AssetPosition, never>;

export function useAccountHeldAssets(
  accountUUID: AccountUUID | undefined,
): readonly AccountAsset[] | undefined {
  const { rows } = useAccountBalances(accountUUID);
  const blacklistedTokenIds = useSelector(blacklistedTokenIdsSelector);
  const shownRows = useMemo(() => {
    const blacklisted = new Set(blacklistedTokenIds);
    return rows?.filter(({ assetId }) => !blacklisted.has(assetId));
  }, [rows, blacklistedTokenIds]);
  const assetIds = useMemo(() => shownRows?.map(row => row.assetId) ?? [], [shownRows]);
  const currencies = useCurrenciesByIds(assetIds);

  return useMemo(
    () =>
      shownRows?.flatMap(row => {
        const currency = currencies.get(row.assetId);
        if (!currency) return [];
        return [
          {
            currency,
            account: {
              assetId: row.assetId,
              balance: new BigNumber(row.balance),
              spendableBalance: new BigNumber(row.spendableBalance),
            },
          },
        ];
      }),
    [shownRows, currencies],
  );
}
