import { useCallback, useMemo } from "react";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { flattenAccounts } from "@ledgerhq/live-common/account/index";
import { accountsSlice, type AccountUUID } from "@domain/entity-account";
import { useSelector } from "LLD/hooks/redux";
import { accountsSelector } from "~/renderer/reducers/accounts";
import type { State } from "~/renderer/reducers";

const { selectAccountLegacyId } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

export type LegacyAssetAccount = Readonly<{ account: AccountLike; parentAccount?: Account }>;

export function useLegacyAccountId(accountUUID: AccountUUID | undefined): string | undefined {
  return useSelector(state =>
    accountUUID ? selectAccountLegacyId(state, accountUUID) : undefined,
  );
}

export function useLegacyAccount(accountUUID: AccountUUID | undefined): Account | undefined {
  return useSelector(state => {
    const legacyId = accountUUID ? selectAccountLegacyId(state, accountUUID) : undefined;
    return legacyId === undefined
      ? undefined
      : accountsSelector(state).find(({ id }) => id === legacyId);
  });
}

export function useLegacyAssetAccount(
  accountUUID: AccountUUID | undefined,
): (assetId: string) => LegacyAssetAccount | undefined {
  const account = useLegacyAccount(accountUUID);
  return useCallback(
    assetId => {
      if (!account) return undefined;
      if (assetId === account.currency.id) return { account };
      const tokenAccount = account.subAccounts?.find(({ token }) => token.id === assetId);
      return tokenAccount ? { account: tokenAccount, parentAccount: account } : undefined;
    },
    [account],
  );
}

export function useLegacyAccountIds(accountUUID: AccountUUID | undefined): readonly string[] {
  const account = useLegacyAccount(accountUUID);
  return useMemo(() => (account ? flattenAccounts([account]).map(({ id }) => id) : []), [account]);
}
