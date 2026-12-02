import { createEntityAdapter, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { findCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { derivationModeFromPath, type DerivationMode } from "@domain/entity-derivation";
import { maskAccountKey } from "@domain/entity-account-descriptor";
import type { AccountId } from "./legacy/schema";
import {
  initialAccountsState,
  type AccountEntry,
  type AccountsState,
  type LegacyAccountEntry,
  type MaskedAccountDescriptor,
  type RemoteAccountEntry,
} from "./schema";
import type { AccountUUID } from "./accountUUID";

const accountsAdapter = createEntityAdapter({
  selectId: (entry: AccountEntry) => entry.accountUUID,
});

const adapterSelectors = accountsAdapter.getSelectors();

export const accountsSlice = createSlice({
  name: "accounts",
  initialState: initialAccountsState,
  reducers: {
    /** The legacy accounts, in their order: replaces every entry backed by one, keeps the remote-only ones after. */
    legacyAccountsSynced: (state, { payload }: PayloadAction<LegacyAccountEntry[]>) => {
      const legacy = new Set(payload.map(entry => entry.accountUUID));
      const remoteOnly = adapterSelectors
        .selectAll(state)
        .filter(entry => !entry.legacyId && !legacy.has(entry.accountUUID));
      accountsAdapter.setAll(state, [...payload, ...remoteOnly]);
      const byLegacyId: AccountsState["byLegacyId"] = {};
      for (const { legacyId, accountUUID } of payload) byLegacyId[legacyId] = accountUUID;
      state.byLegacyId = byLegacyId;
    },
    /** Accounts no legacy account backs, after the others; an account already listed is left as is. */
    remoteAccountsAdded: (state, { payload }: PayloadAction<RemoteAccountEntry[]>) => {
      accountsAdapter.addMany(state, payload);
    },
    /** Removes remote-only accounts; one a legacy account backs stays. */
    remoteAccountsRemoved: (state, { payload }: PayloadAction<AccountUUID[]>) => {
      accountsAdapter.removeMany(
        state,
        payload.filter(accountUUID => !state.entities[accountUUID]?.legacyId),
      );
    },
  },
  selectors: {
    /** Every account, in the user's order. */
    selectAccountEntries: (state): AccountEntry[] => adapterSelectors.selectAll(state),
    selectAccountUUIDs: (state): AccountUUID[] => state.ids,
    selectAccountEntry: (state, accountUUID: AccountUUID): AccountEntry | undefined =>
      adapterSelectors.selectById(state, accountUUID),
    /** The legacy account id behind an account, absent for a remote-only one: the boundary with legacy code. */
    selectAccountLegacyId: (state, accountUUID: AccountUUID): AccountId | undefined =>
      state.entities[accountUUID]?.legacyId,
    /** The account behind a legacy account id, for the boundary with legacy screens. */
    selectAccountUUIDByLegacyId: (state, legacyId: AccountId): AccountUUID | undefined =>
      state.byLegacyId[legacyId],
    /** The native currency of the account's network, absent for a network the registry does not know. */
    selectAccountCurrency: (state, accountUUID: AccountUUID): CryptoCurrency | undefined => {
      const descriptor = state.entities[accountUUID]?.descriptor;
      return descriptor && findCryptoCurrencyById(descriptor.network);
    },
    /** The legacy derivation mode matching the account's descriptor path, or null when none does. */
    selectAccountDerivationMode: (state, accountUUID: AccountUUID): DerivationMode | null => {
      const descriptor = state.entities[accountUUID]?.descriptor;
      if (!descriptor) return null;
      const currency = findCryptoCurrencyById(descriptor.network);
      if (!currency) return null;
      return derivationModeFromPath(currency, descriptor.path);
    },
    /** The descriptor of an account to show: its key is masked, never given in full. */
    selectMaskedAccountDescriptor: (
      state,
      accountUUID: AccountUUID,
    ): MaskedAccountDescriptor | undefined => {
      const descriptor = state.entities[accountUUID]?.descriptor;
      return (
        descriptor && {
          purpose: descriptor.purpose,
          version: descriptor.version,
          type: descriptor.type,
          network: descriptor.network,
          key: maskAccountKey(descriptor.key),
          path: descriptor.path,
        }
      );
    },
  },
});

export const { legacyAccountsSynced, remoteAccountsAdded, remoteAccountsRemoved } =
  accountsSlice.actions;
