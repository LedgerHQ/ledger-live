import { isCantonAccount } from "@ledgerhq/coin-canton/bridge/serialization";
import { getDefaultAccountName } from "@domain/entity-account-name";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Account, AnyAccountId } from "@ledgerhq/types-live";

export type AddAccountsConfig = {
  selectedAccounts: Account[];
  editedNames: { [accountId: AnyAccountId]: string };
  isReonboarding?: boolean;
  accountToReonboard?: Account;
  onboardingResult?: {
    completedAccount: Account;
  };
};

export function getCreatableAccount(
  selectedAccounts: Account[],
  isReonboarding?: boolean,
  accountToReonboard?: Account,
): Account | undefined {
  if (isReonboarding && accountToReonboard) {
    return accountToReonboard;
  }
  return selectedAccounts.find(account => !account.used);
}

export function getImportableAccounts(selectedAccounts: Account[]): Account[] {
  // Already-onboarded Canton accounts are importable even when unfunded (used=false). LIVE-32985
  return selectedAccounts.filter(
    account => account.used || (isCantonAccount(account) && account.cantonResources.isOnboarded),
  );
}

function resolveAccountName(
  account: Account,
  editedNames: { [accountId: AnyAccountId]: string },
): string {
  return editedNames[account.id] || getDefaultAccountName(account);
}

export function resolveCreatableAccountName(
  creatableAccount: Account | undefined,
  currency: CryptoCurrency,
  editedNames: { [accountId: AnyAccountId]: string },
  importableAccountsCount: number,
): string {
  if (!creatableAccount) {
    return `${currency.name} ${importableAccountsCount + 1}`;
  }
  return resolveAccountName(creatableAccount, editedNames);
}

export function prepareAccountsForReonboarding(
  accountToReonboard: Account,
  completedAccount: Account,
  editedNames: { [accountId: AnyAccountId]: string },
): {
  accounts: Account[];
  renamings: { [accountId: AnyAccountId]: string };
} {
  const updatedAccount = {
    ...accountToReonboard,
    ...completedAccount,
    id: accountToReonboard.id,
  };

  return {
    accounts: [updatedAccount],
    renamings: {
      [updatedAccount.id]:
        editedNames[accountToReonboard.id] || getDefaultAccountName(updatedAccount),
    },
  };
}

export function prepareAccountsForNewOnboarding(
  importableAccounts: Account[],
  completedAccount: Account | undefined,
  editedNames: { [accountId: AnyAccountId]: string },
): {
  accounts: Account[];
  renamings: { [accountId: AnyAccountId]: string };
} {
  const accounts = [...importableAccounts];
  if (completedAccount) {
    accounts.push(completedAccount);
  }

  // on previous step we don't have a partyId yet for onboarding account
  // so editedNames use a temporary account ID
  // since only one account is onboarded at a time, we can filter out importableAccounts renamings
  // what is left belongs to the onboarded account
  const importableAccountIds = new Set(importableAccounts.map(acc => acc.id));
  const [, completedAccountName] =
    Object.entries(editedNames).find(([accountId]) => !importableAccountIds.has(accountId)) || [];

  const renamings = Object.fromEntries(
    accounts.map(account => {
      let accountName = editedNames[account.id];

      if (completedAccount && account.id === completedAccount.id && completedAccountName) {
        accountName = completedAccountName;
      }

      return [account.id, accountName || getDefaultAccountName(account)];
    }),
  );

  return { accounts, renamings };
}

export function prepareAccountsForAdding(config: AddAccountsConfig): {
  accounts: Account[];
  renamings: { [accountId: AnyAccountId]: string };
} {
  const { selectedAccounts, editedNames, isReonboarding, accountToReonboard, onboardingResult } =
    config;

  const importableAccounts = getImportableAccounts(selectedAccounts);
  const completedAccount = onboardingResult?.completedAccount;

  if (isReonboarding && completedAccount && accountToReonboard) {
    return prepareAccountsForReonboarding(accountToReonboard, completedAccount, editedNames);
  }

  return prepareAccountsForNewOnboarding(importableAccounts, completedAccount, editedNames);
}
