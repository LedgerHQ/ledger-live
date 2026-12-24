import { useMemo } from "react";
import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import { useSelector } from "LLD/hooks/redux";
import { Account, AccountLike, AnyAccountId, WalletApiAccountId } from "@ledgerhq/types-live";
import { flattenAccountsSelector } from "~/renderer/reducers/accounts";

export type SwapDefaultAccountsState = {
  defaultAccount?: AccountLike;
  defaultParentAccount?: Account;
  defaultAccountId?:
    | AnyAccountId
    | WalletApiAccountId
    | {
        fromAccountId?: AnyAccountId | WalletApiAccountId;
        toAccountId?: AnyAccountId | WalletApiAccountId;
      };
  defaultParentAccountId?: AnyAccountId;
} | null;

export type SwapDefaultAccounts = {
  resolvedDefaultFromAccount: AccountLike | undefined;
  resolvedDefaultFromParentAccount: Account | undefined;
  resolvedDefaultToAccount: AccountLike | undefined;
  resolvedDefaultToParentAccount: Account | undefined;
};

const findAccount = (
  accounts: AccountLike[],
  accountId: AnyAccountId | WalletApiAccountId,
): AccountLike | undefined =>
  accounts.find(({ id }) => id === accountId || getWalletApiIdFromAccountId(id) === accountId);

const findParentAccount = (
  accounts: AccountLike[],
  child: AccountLike | undefined,
): Account | undefined => {
  if (child?.type !== "TokenAccount") return undefined;
  const candidate = accounts.find(acc => acc.id === child.parentId);
  return candidate?.type === "Account" ? candidate : undefined;
};

export const useSwapDefaultAccounts = (state: SwapDefaultAccountsState): SwapDefaultAccounts => {
  const accounts = useSelector(flattenAccountsSelector);

  const requestedFromAccountId =
    typeof state?.defaultAccountId === "object"
      ? state?.defaultAccountId?.fromAccountId
      : undefined;

  const requestedToAccountId =
    typeof state?.defaultAccountId === "string"
      ? state.defaultAccountId
      : state?.defaultAccountId?.toAccountId;

  const resolvedDefaultToAccount = useMemo(() => {
    if (state?.defaultAccount) return state.defaultAccount;
    return requestedToAccountId ? findAccount(accounts, requestedToAccountId) : undefined;
  }, [accounts, state?.defaultAccount, requestedToAccountId]);

  const resolvedDefaultFromAccount = useMemo(
    () => (requestedFromAccountId ? findAccount(accounts, requestedFromAccountId) : undefined),
    [accounts, requestedFromAccountId],
  );

  const resolvedDefaultToParentAccount = useMemo(() => {
    if (state?.defaultParentAccount) return state.defaultParentAccount;
    if (state?.defaultParentAccountId) {
      const candidate = accounts.find(acc => acc.id === state.defaultParentAccountId);
      return candidate?.type === "Account" ? candidate : undefined;
    }
    return findParentAccount(accounts, resolvedDefaultToAccount);
  }, [
    accounts,
    state?.defaultParentAccount,
    state?.defaultParentAccountId,
    resolvedDefaultToAccount,
  ]);

  const resolvedDefaultFromParentAccount = useMemo(
    () => findParentAccount(accounts, resolvedDefaultFromAccount),
    [accounts, resolvedDefaultFromAccount],
  );

  return {
    resolvedDefaultFromAccount,
    resolvedDefaultFromParentAccount,
    resolvedDefaultToAccount,
    resolvedDefaultToParentAccount,
  };
};
