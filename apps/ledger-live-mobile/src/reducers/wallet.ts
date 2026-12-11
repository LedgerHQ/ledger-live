import { useCallback } from "react";
import { combineReducers, type Dispatch } from "@reduxjs/toolkit";
import {
  accountNamesSlice,
  accountNameWithDefaultSelector as entityAccountNameWithDefault,
  setAccountName as setAccountNameRTK,
  initFromUserData,
} from "@domain/entity-account-name";
import { setContacts, type ContactsState } from "@domain/entity-contact";
import { walletSyncSlice, walletSyncUpdate, type WSState } from "@domain/entity-wallet-sync";
import { accountsSlice, remoteAccountsAdded } from "@domain/entity-account";
import {
  exportRemoteAccounts,
  importRemoteAccounts,
  seedRemoteAccounts,
} from "@domain/entity-account/cloud-sync";
import { migrateLegacyEntry } from "@ledgerhq/live-common/walletSync/accounts";
import {
  recentAddressesSlice,
  updateRecentAddresses,
  type RecentAddressesState,
} from "@domain/entity-recent-addresses";
import type { State } from "./types";
import { shallowEqual } from "react-redux";
import { useSelector } from "~/context/hooks";
import type { Account, AccountLike, AccountUserData } from "@ledgerhq/types-live";

const walletReducer = combineReducers({
  accountNames: accountNamesSlice.reducer,
  walletSync: walletSyncSlice.reducer,
  recentAddresses: recentAddressesSlice.reducer,
});

export type WalletState = ReturnType<typeof walletReducer>;

export const INITIAL_STATE: WalletState = walletReducer(undefined, { type: "@@INIT" });

export const walletSelector = (state: State): WalletState => state.wallet;

export type ExportedWalletState = {
  walletSyncState: WSState;
  /** The remote-only accounts: one lost at restart would be deleted from Ledger Sync. */
  remoteAccounts: string[];
  accountsData: {
    accountNames: Array<[string, string]>;
  };
  contacts: ContactsState["contacts"];
  recentAddresses: RecentAddressesState;
};

type WalletPersistenceState = Pick<State, "wallet" | "contacts" | "accountEntries">;

const { selectAccountEntries } = accountsSlice.getSelectors(
  (state: WalletPersistenceState) => state.accountEntries,
);

const remoteAccountsOf = (state: WalletPersistenceState) =>
  exportRemoteAccounts(selectAccountEntries(state));

/** Not the slice identity: the legacy accounts' mirror changes it on every account update. */
const remoteAccountsDiffer = (a: WalletPersistenceState, b: WalletPersistenceState) => {
  if (a.accountEntries === b.accountEntries) return false;
  const before = remoteAccountsOf(a);
  const after = remoteAccountsOf(b);
  return before.length !== after.length || before.some((descriptor, i) => descriptor !== after[i]);
};

export const exportWalletState = (state: WalletPersistenceState): ExportedWalletState => ({
  walletSyncState: state.wallet.walletSync.walletSyncState,
  remoteAccounts: remoteAccountsOf(state),
  accountsData: {
    accountNames: Array.from(state.wallet.accountNames),
  },
  contacts: state.contacts.contacts,
  recentAddresses: state.wallet.recentAddresses,
});

export const walletStateExportShouldDiffer = (
  a: WalletPersistenceState,
  b: WalletPersistenceState,
): boolean =>
  a.wallet.walletSync.walletSyncState !== b.wallet.walletSync.walletSyncState ||
  remoteAccountsDiffer(a, b) ||
  a.wallet.accountNames !== b.wallet.accountNames ||
  a.contacts.contacts !== b.contacts.contacts ||
  a.wallet.recentAddresses !== b.wallet.recentAddresses;

export const importWalletState =
  (payload: Partial<ExportedWalletState> & { nonImportedAccountInfos?: unknown }) =>
  (dispatch: Dispatch): void => {
    if (payload.accountsData?.accountNames) {
      dispatch(
        initFromUserData(payload.accountsData.accountNames.map(([id, name]) => ({ id, name }))),
      );
    }
    if (payload.walletSyncState !== undefined) {
      dispatch(walletSyncUpdate(payload.walletSyncState));
    }
    if (Array.isArray(payload.remoteAccounts)) {
      dispatch(remoteAccountsAdded(importRemoteAccounts(payload.remoteAccounts)));
    } else if (payload.walletSyncState && "nonImportedAccountInfos" in payload) {
      // Saved by a version without remoteAccounts: its failed imports are in the cached v1 slice.
      const cached = payload.walletSyncState.data?.accounts;
      const seeded = seedRemoteAccounts(cached, payload.nonImportedAccountInfos, {
        migrateLegacyEntry,
      });
      dispatch(remoteAccountsAdded(seeded));
    }
    if (payload.contacts !== undefined) {
      dispatch(setContacts(payload.contacts));
    }
    if (payload.recentAddresses !== undefined) {
      dispatch(updateRecentAddresses(payload.recentAddresses));
    }
  };

// Positional-argument wrappers kept so existing call sites need no change.

export const setAccountName = (accountId: string, name: string) =>
  setAccountNameRTK({ accountId, name });

export { updateRecentAddresses };

export const accountNameWithDefaultSelector = (state: WalletState, account: AccountLike): string =>
  entityAccountNameWithDefault(state.accountNames, account);

export const accountUserDataExportSelector = (
  state: WalletState,
  { account }: { account: Account },
): AccountUserData => {
  return {
    id: account.id,
    name: accountNameWithDefaultSelector(state, account),
  };
};

export function latestDistantStateSelector(state: State): WSState["data"] {
  return walletSelector(state).walletSync.walletSyncState.data;
}

export function latestDistantVersionSelector(state: State): number {
  return walletSelector(state).walletSync.walletSyncState.version;
}

export function recentAddressesSelector(state: State): RecentAddressesState {
  return walletSelector(state).recentAddresses;
}

const getAccountName = (
  state: State,
  account: AccountLike | null | undefined,
): string | undefined =>
  !account ? undefined : entityAccountNameWithDefault(state.wallet.accountNames, account);

export const useMaybeAccountName = (
  account: AccountLike | null | undefined,
): string | undefined => {
  const selector = useCallback((state: State) => getAccountName(state, account), [account]);
  return useSelector(selector);
};

export const useBatchMaybeAccountName = (
  accounts: (AccountLike | null | undefined)[],
): (string | undefined)[] => {
  const selector = useCallback(
    (state: State) => accounts.map(account => getAccountName(state, account)),
    [accounts],
  );
  return useSelector(selector, shallowEqual);
};

export const useAccountName = (account: AccountLike) => {
  const selector = useCallback(
    (state: State) => entityAccountNameWithDefault(state.wallet.accountNames, account),
    [account],
  );
  return useSelector(selector);
};

export default walletReducer;
