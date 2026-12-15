import React from "react";
import { useAccountData } from "@features/platform-account-data";
import type { AccountUUID } from "@domain/entity-account";
import type { Account } from "@ledgerhq/types-live";
import type { AccountDataTarget } from "LLD/hooks/useAccountDataTargets";
import { useRefreshOnRevisionChange } from "LLD/hooks/useRefreshOnRevisionChange";
import { operationsRevision } from "../utils/operationsRevision";

function AccountOperationsQuery({
  account,
  accountUUID,
}: Readonly<{ account: Account; accountUUID: AccountUUID }>) {
  const { refresh } = useAccountData("operations", accountUUID);
  useRefreshOnRevisionChange(refresh, operationsRevision(account));
  return null;
}

export function AccountOperationsQueries({
  targets,
}: Readonly<{ targets: readonly AccountDataTarget[] }>) {
  return targets.map(target => (
    <AccountOperationsQuery
      key={target.accountUUID}
      account={target.account}
      accountUUID={target.accountUUID}
    />
  ));
}
