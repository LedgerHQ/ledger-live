import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import { getAccountDataRuntime, type AccountDataSource } from "@domain/api-account-data";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { withCountervalues, type CountervaluesHost } from "@domain/api-market-countervalues";
import {
  accountsSlice,
  connectAccountsStore,
  type AccountsReduxStore,
} from "@domain/entity-account";
import {
  addDiscoveredAccounts as storeDiscoveredAccounts,
  type DiscoveredAccountToAdd,
} from "@features/platform-account-add";
import { createCoinModuleSource } from "@features/platform-account-source-coin-module";
import { countervaluesStateSelector } from "@features/platform-market-countervalues";
import { selectFeature } from "@shared/feature-flags";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { addAccountsAction, sameAccountIdentity } from "@ledgerhq/live-common/account/addAccounts";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { createCoinModuleHost } from "@ledgerhq/live-common/account-data/coin-module/createCoinModuleHost";
import { setAccountModuleCurrencies } from "@ledgerhq/live-common/bridge/generic-coin-framework/account-module/config";
import { syncDetached } from "@ledgerhq/live-common/account-data/full-sync/syncDetached";
import {
  createFullSyncSource,
  type FullSyncHost,
} from "@ledgerhq/live-common/account-data/full-sync/createFullSyncSource";
import type { Account } from "@ledgerhq/types-live";
import { track } from "@shared/analytics";
import { DdRum, ErrorSource } from "@datadog/mobile-react-native";
import { updateAccountWithUpdater } from "~/actions/accounts";
import { prepareCurrency } from "~/bridge/cache";
import { accountsSelector } from "~/reducers/accounts";
import {
  blacklistedTokenIdsSelector,
  confirmationsNbForCurrencySelector,
} from "~/reducers/settings";
import type { State } from "~/reducers/types";

const { selectAccountEntry } = accountsSlice.getSelectors((state: State) => state.accountEntries);

/** The app's account data sources, in rank order: for each account, the first that serves it answers. */
export function accountDataSources(
  getState: () => State,
  dispatch: (action: { type: string }) => unknown,
): readonly AccountDataSource[] {
  setAccountModuleCurrencies(() => {
    const flag = selectFeature(getState(), "accountModuleAccountSource");
    return flag.enabled ? (flag.params?.currencies ?? []) : [];
  });
  const blacklistedTokenIds = () => blacklistedTokenIdsSelector(getState());
  const countervalues: CountervaluesHost = {
    rates: () => countervaluesStateSelector(getState()),
    findCurrency: assetId =>
      findCryptoCurrencyById(assetId) ?? getCryptoAssetsStore().findTokenById(assetId),
  };
  const fullSyncHost: FullSyncHost = {
    findAccount: accountUUID => {
      const state = getState();
      const legacyId = selectAccountEntry(state, accountUUID)?.legacyId;
      return legacyId === undefined
        ? undefined
        : accountsSelector(state).find(account => account.id === legacyId);
    },
    prepareCurrency,
    updateAccountWithUpdater: (accountId, updater) =>
      dispatch(updateAccountWithUpdater({ accountId, updater })),
    blacklistedTokenIds,
    confirmationsNb: currency => confirmationsNbForCurrencySelector(getState(), { currency }),
    trackAnalytics: (event, properties) => void track(event, properties),
  };
  return [
    withCountervalues(
      createCoinModuleSource(createCoinModuleHost({ blacklistedTokenIds })),
      countervalues,
    ),
    withCountervalues(createFullSyncSource(fullSyncHost), countervalues),
  ];
}

/** Syncs each discovered account with its context, adds those the store does not hold yet, then throws if any sync failed. */
export function addDiscoveredAccounts(
  accounts: readonly DiscoveredAccountToAdd<AccountDescriptor>[],
  getState: () => State,
  dispatch: (action: { type: string }) => unknown,
  synced?: readonly Account[],
): Promise<void> {
  const alreadySynced = new Map(accounts.map((item, index) => [item, synced?.[index]]));
  const syncOptions = {
    prepareCurrency,
    blacklistedTokenIds: blacklistedTokenIdsSelector(getState()),
  };
  return storeDiscoveredAccounts(accounts, {
    sync: item => {
      const account = alreadySynced.get(item);
      return account
        ? Promise.resolve(account)
        : syncDetached(item.descriptor, syncOptions, undefined, item.context);
    },
    isHeld: (account, descriptor) => {
      const state = getState();
      return (
        selectAccountEntry(state, computeAccountUUID(descriptor)) !== undefined ||
        accountsSelector(state).some(existing => sameAccountIdentity(existing, account))
      );
    },
    add: scannedAccounts => {
      dispatch(
        addAccountsAction({
          existingAccounts: accountsSelector(getState()),
          scannedAccounts: [...scannedAccounts],
          selectedIds: scannedAccounts.map(({ id }) => id),
          renamings: {},
        }),
      );
    },
  });
}

/** Keeps `accountEntries` in step with the legacy accounts. */
export function connectAccounts(store: AccountsReduxStore<State>) {
  return connectAccountsStore(store, {
    selectLegacyAccounts: accountsSelector,
    toDescriptor: fromLegacyAccount,
    onError: error => {
      const message = "Account left out of the accounts slice";
      console.warn(message, error);
      // Not gated on `isDatadogEnabled`: importing `~/datadog` here is circular; a call before init is ignored.
      DdRum.addError(
        message,
        ErrorSource.SOURCE,
        error instanceof Error ? (error.stack ?? "") : "",
      );
    },
  });
}

/** Account discovery on the Device Intent session, with the legacy scan rules: UI reaches account data only through this file. */
export { deriveOnSession } from "@ledgerhq/live-common/account-data/discovery/deriveOnSession";
export { legacyScanRules } from "@ledgerhq/live-common/account-data/discovery/legacyScanRules";
export {
  completeOnSession,
  needsCompletion,
} from "@ledgerhq/live-common/account-data/discovery/completeOnSession";

/** The address and native balance of a discovered account. One whose key is not its receive address takes a detached sync for both. */
export function readDiscoveredAccount(
  descriptor: AccountDescriptor,
  getState: () => State,
  dispatch: ThunkDispatch<unknown, unknown, UnknownAction>,
  signal: AbortSignal,
): Promise<{ address: string; balance: string }> {
  const read = <K extends "receive" | "balance">(kind: K) =>
    dispatch((_dispatch, _getState, extra) =>
      getAccountDataRuntime(extra).router.read(kind, descriptor, { signal }),
    );
  return read("receive").then(
    async ({ data: { address } }) => {
      const [native] = (await read("balance")).data;
      return { address, balance: native?.balance ?? "0" };
    },
    async () => {
      const account = await syncDetached(
        descriptor,
        { prepareCurrency, blacklistedTokenIds: blacklistedTokenIdsSelector(getState()) },
        signal,
      );
      return { address: account.freshAddress, balance: account.balance.toFixed() };
    },
  );
}

/** Syncs each selected account without adding it: the legacy accounts a family flow takes over before it adds them. */
export function syncDiscoveredAccounts(
  accounts: readonly DiscoveredAccountToAdd<AccountDescriptor>[],
  getState: () => State,
): Promise<Account[]> {
  const syncOptions = {
    prepareCurrency,
    blacklistedTokenIds: blacklistedTokenIdsSelector(getState()),
  };
  return Promise.all(
    accounts.map(({ descriptor, context }) =>
      syncDetached(descriptor, syncOptions, undefined, context),
    ),
  );
}

/** The legacy accounts the store holds for these descriptors, in that order; a descriptor no legacy account backs is left out. */
export function legacyAccountsOf(
  descriptors: readonly AccountDescriptor[],
  getState: () => State,
): Account[] {
  const state = getState();
  const accounts = accountsSelector(state);
  return descriptors.flatMap(descriptor => {
    const legacyId = selectAccountEntry(state, computeAccountUUID(descriptor))?.legacyId;
    const account = accounts.find(({ id }) => id === legacyId);
    return account ? [account] : [];
  });
}
