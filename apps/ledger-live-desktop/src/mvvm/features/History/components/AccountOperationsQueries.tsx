import React, { useEffect } from "react";
import { useAccountData } from "@features/platform-account-data";
import type { AccountUUID } from "@domain/entity-account";
import type { Account } from "@ledgerhq/types-live";
import type { AccountDataTarget } from "LLD/hooks/useAccountDataTargets";
import { useRefreshOnRevisionChange } from "LLD/hooks/useRefreshOnRevisionChange";
import type { LoadMoreRegistry } from "../hooks/useLoadMoreRegistry";
import { operationsRevision } from "../utils/operationsRevision";

function AccountOperationsQuery({
  account,
  accountUUID,
  registry,
}: Readonly<{ account: Account; accountUUID: AccountUUID; registry?: LoadMoreRegistry }>) {
  const { refresh, loadMore } = useAccountData("operations", accountUUID);
  useRefreshOnRevisionChange(refresh, operationsRevision(account));
  useEffect(() => registry?.register(accountUUID, loadMore), [accountUUID, loadMore, registry]);
  return null;
}

export function AccountOperationsQueries({
  targets,
  registry,
}: Readonly<{ targets: readonly AccountDataTarget[]; registry?: LoadMoreRegistry }>) {
  return targets.map(target => (
    <AccountOperationsQuery
      key={target.accountUUID}
      account={target.account}
      accountUUID={target.accountUUID}
      registry={registry}
    />
  ));
}
