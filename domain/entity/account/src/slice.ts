import { createEntityAdapter, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { accountDescriptorKey, AccountKeySchema } from "@domain/entity-account-descriptor";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { derivationFromPath, type DerivationTag } from "@domain/entity-derivation-mode";
import type { Address, NetworkId } from "@domain/entity-network";
import type { AccountId } from "./legacy/schema";
import {
  initialAccountsState,
  type AccountEntry,
  type AccountsState,
  type LegacyAccountEntry,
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
    /** The remote-only accounts, exactly: adds and removes them, leaves the legacy-backed ones. */
    remoteAccountsSynced: (state, { payload }: PayloadAction<RemoteAccountEntry[]>) => {
      const next = new Set(payload.map(entry => entry.accountUUID));
      const stale = adapterSelectors
        .selectAll(state)
        .filter(entry => !entry.legacyId && !next.has(entry.accountUUID))
        .map(entry => entry.accountUUID);
      accountsAdapter.removeMany(state, stale);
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
    /** Address accounts only; the hex case is ignored. */
    selectAccountUUIDByAddress: (
      state,
      network: NetworkId,
      address: Address,
    ): AccountUUID | undefined => {
      const key = AccountKeySchema.safeParse(address);
      if (!key.success) return undefined;
      return adapterSelectors
        .selectAll(state)
        .find(
          ({ descriptor }) =>
            descriptor.type === "address" &&
            accountDescriptorKey(descriptor) ===
              accountDescriptorKey({ ...descriptor, network, key: key.data }),
        )?.accountUUID;
    },
    /** The derivation tag matching the account's descriptor path, or null when none does or the account has none. */
    selectAccountDerivationTag: (state, accountUUID: AccountUUID): DerivationTag | null => {
      const descriptor = state.entities[accountUUID]?.descriptor;
      if (!descriptor) return null;
      const currency = findCryptoCurrencyById(descriptor.network);
      if (!currency) return null;
      return derivationFromPath(currency, descriptor.path)?.tag ?? null;
    },
  },
});

export const {
  legacyAccountsSynced,
  remoteAccountsAdded,
  remoteAccountsRemoved,
  remoteAccountsSynced,
} = accountsSlice.actions;
