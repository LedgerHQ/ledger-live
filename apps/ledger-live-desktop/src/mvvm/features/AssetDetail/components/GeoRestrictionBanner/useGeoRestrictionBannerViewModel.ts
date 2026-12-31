import { useMemo } from "react";
import type { Account, AccountLike, DistributionItem } from "@ledgerhq/types-live";
import { anyGeoRestricted } from "@features/flow-account-detail-notices";
import { useSelector } from "LLD/hooks/redux";
import { accountsSelector } from "~/renderer/reducers/accounts";

type Params = Readonly<{
  distributionItem?: DistributionItem;
}>;

const toMainAccount = (account: AccountLike, accounts: readonly Account[]) =>
  account.type === "TokenAccount" ? accounts.find(({ id }) => id === account.parentId) : account;

export function useGeoRestrictionBannerViewModel({ distributionItem }: Params) {
  const accounts = useSelector(accountsSelector);

  const show = useMemo(
    () =>
      anyGeoRestricted(
        (distributionItem?.accounts ?? []).map(
          account => toMainAccount(account, accounts)?.readiness,
        ),
      ),
    [distributionItem, accounts],
  );

  return { show };
}
