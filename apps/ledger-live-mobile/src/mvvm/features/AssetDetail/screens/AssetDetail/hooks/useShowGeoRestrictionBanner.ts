import { useMemo } from "react";
import type { Account, AccountLike, DistributionItem } from "@ledgerhq/types-live";
import { anyGeoRestricted } from "@features/flow-account-detail-notices";
import { useSelector } from "~/context/hooks";
import { accountsSelector } from "~/reducers/accounts";

const toMainAccount = (account: AccountLike, accounts: readonly Account[]) =>
  account.type === "TokenAccount" ? accounts.find(({ id }) => id === account.parentId) : account;

export function useShowGeoRestrictionBanner(distributionItem?: DistributionItem): boolean {
  const accounts = useSelector(accountsSelector);

  return useMemo(
    () =>
      anyGeoRestricted(
        (distributionItem?.accounts ?? []).map(
          account => toMainAccount(account, accounts)?.readiness,
        ),
      ),
    [distributionItem, accounts],
  );
}
