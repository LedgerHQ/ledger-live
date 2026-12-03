import { useCallback, useMemo } from "react";
import type { Account } from "@ledgerhq/types-live";
import { AccountIdSchema, accountsSlice } from "@domain/entity-account";
import { accountNameWithDefaultSelector } from "@domain/entity-account-name";
import type { AccountSettingsAdapter } from "@features/flow-account-detail-settings/web";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useSyncPhase } from "LLD/hooks/useSyncPhase";
import { removeAccount, updateAccount } from "~/renderer/actions/accounts";
import { setAccountName, walletSelector } from "~/renderer/reducers/wallet";

const { selectAccountUUIDByLegacyId, selectMaskedAccountDescriptor } = accountsSlice.getSelectors();

export function useAccountSettingsAdapter(): AccountSettingsAdapter<Account> {
  const dispatch = useDispatch();
  const { accountNames } = useSelector(walletSelector);
  const isNameEditDisabled = useSyncPhase() === "syncing";
  const accountEntries = useSelector(state => state.accountEntries);

  const getAdvancedLogs = useCallback(
    (account: Account) => {
      const legacyId = AccountIdSchema.safeParse(account.id);
      const accountUUID = legacyId.success
        ? selectAccountUUIDByLegacyId(accountEntries, legacyId.data)
        : undefined;
      return (accountUUID && selectMaskedAccountDescriptor(accountEntries, accountUUID)) || {};
    },
    [accountEntries],
  );

  const getAccountName = useCallback(
    (account: Account) => accountNameWithDefaultSelector(accountNames, account),
    [accountNames],
  );

  const renameAccount = useCallback(
    (account: Account, name: string) => {
      dispatch(updateAccount(account));
      dispatch(setAccountName(account.id, name));
    },
    [dispatch],
  );

  const removeAccountFromPortfolio = useCallback(
    (account: Account) => {
      dispatch(removeAccount(account));
    },
    [dispatch],
  );

  return useMemo(
    () => ({
      isNameEditDisabled,
      getAccountName,
      getAdvancedLogs,
      renameAccount,
      removeAccount: removeAccountFromPortfolio,
    }),
    [
      isNameEditDisabled,
      getAccountName,
      getAdvancedLogs,
      renameAccount,
      removeAccountFromPortfolio,
    ],
  );
}
