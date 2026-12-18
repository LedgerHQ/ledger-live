import { useMemo } from "react";
import { AccountIdSchema, accountsSlice, type AccountUUID } from "@domain/entity-account";
import type { Account } from "@ledgerhq/types-live";
import { useSelector } from "LLD/hooks/redux";
import type { State } from "~/renderer/reducers";

const { selectAccountUUIDByLegacyId } = accountsSlice.getSelectors();

export type AccountDataTarget = {
  account: Account;
  accountUUID: AccountUUID;
};

export function useAccountDataTargets(rootAccounts: Account[]): AccountDataTarget[] {
  const accountEntries = useSelector((state: State) => state.accountEntries);

  return useMemo(
    () =>
      rootAccounts.flatMap((account): AccountDataTarget[] => {
        const legacyId = AccountIdSchema.safeParse(account.id);
        if (!legacyId.success) return [];
        const accountUUID = selectAccountUUIDByLegacyId(accountEntries, legacyId.data);
        return accountUUID ? [{ account, accountUUID }] : [];
      }),
    [accountEntries, rootAccounts],
  );
}
