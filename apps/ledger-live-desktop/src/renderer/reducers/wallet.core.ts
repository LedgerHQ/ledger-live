import { combineReducers, type Dispatch } from "@reduxjs/toolkit";
import { accountNamesSlice, initFromUserData } from "@domain/entity-account-name";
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
import type { State } from ".";

export const walletReducer = combineReducers({
  accountNames: accountNamesSlice.reducer,
  walletSync: walletSyncSlice.reducer,
  recentAddresses: recentAddressesSlice.reducer,
});

export type WalletState = ReturnType<typeof walletReducer>;

export const initialState: WalletState = walletReducer(undefined, { type: "@@INIT" });

export type ExportedWalletState = {
  walletSyncState: WSState;
  /** The remote-only accounts: one lost at restart would be removed from Ledger Sync. */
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

/** Not the slice identity: the boot mirror of the legacy accounts would overwrite app.wallet before it is read. */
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
