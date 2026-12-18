import React from "react";
import { useAccountData } from "@features/platform-account-data";
import type { AccountUUID } from "@domain/entity-account";
import type { Account } from "@ledgerhq/types-live";
import { accountBalanceRevision } from "LLD/hooks/accountBalanceRevision";
import type { AccountDataTarget } from "LLD/hooks/useAccountDataTargets";
import { useRefreshOnRevisionChange } from "LLD/hooks/useRefreshOnRevisionChange";

function AccountBalanceQuery({
  account,
  accountUUID,
}: Readonly<{ account: Account; accountUUID: AccountUUID }>) {
  const { refresh } = useAccountData("balance", accountUUID);
  useRefreshOnRevisionChange(refresh, accountBalanceRevision(account));
  return null;
}

export function AccountBalanceQueries({
  targets,
}: Readonly<{ targets: readonly AccountDataTarget[] }>) {
  return targets.map(target => (
    <AccountBalanceQuery
      key={target.accountUUID}
      account={target.account}
      accountUUID={target.accountUUID}
    />
  ));
}
