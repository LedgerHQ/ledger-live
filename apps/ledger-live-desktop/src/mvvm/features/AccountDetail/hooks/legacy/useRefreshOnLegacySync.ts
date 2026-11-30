import { useEffect, useRef } from "react";
import type { AccountUUID } from "@domain/entity-account";
import { useAccountData } from "@features/platform-account-data";
import { ACCOUNT_DETAIL_OPERATIONS_QUERY } from "../useAccountReads";
import { useLegacyAccount } from "./useLegacyAccount";

export function useRefreshOnLegacySync(accountUUID: AccountUUID): void {
  const legacyAccount = useLegacyAccount(accountUUID);
  const { refresh: refreshBalance } = useAccountData("balance", accountUUID);
  const { refresh: refreshOperations } = useAccountData("operations", accountUUID, {
    query: ACCOUNT_DETAIL_OPERATIONS_QUERY,
  });
  const { refresh: refreshStatus } = useAccountData("accountStatus", accountUUID);
  const { refresh: refreshReceive } = useAccountData("receive", accountUUID);
  const readLegacyAccount = useRef(legacyAccount);

  useEffect(() => {
    if (readLegacyAccount.current === legacyAccount) return;
    readLegacyAccount.current = legacyAccount;
    void Promise.allSettled([
      refreshBalance(),
      refreshOperations(),
      refreshStatus(),
      refreshReceive(),
    ]);
  }, [legacyAccount, refreshBalance, refreshOperations, refreshStatus, refreshReceive]);
}
