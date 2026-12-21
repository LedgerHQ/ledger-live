import { createDynamicMiddleware, type Middleware } from "@reduxjs/toolkit";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import {
  addDiscoveredAccounts as storeDiscoveredAccounts,
  type DiscoveredAccountToAdd,
} from "@features/platform-account-add";
import type { AccountDataSource } from "@domain/api-account-data";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { withCountervalues, type CountervaluesHost } from "@domain/api-market-countervalues";
import {
  accountsSlice,
  connectAccountsStore,
  type AccountsReduxStore,
} from "@domain/entity-account";
import {
  createAccountModuleHost,
  createCoinModuleSource,
} from "@features/platform-account-source-coin-module";
import {
  connectAccountModuleData,
  createMemoryAccountStores,
  createReduxAccountStores,
  type AccountModuleDataReduxStore,
} from "@features/platform-coin-modules";
import { countervaluesStateSelector } from "@features/platform-market-countervalues";
import { selectFeature } from "@shared/feature-flags";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { addAccountsAction, sameAccountIdentity } from "@ledgerhq/live-common/account/addAccounts";
import { accountModuleHostPorts } from "@ledgerhq/live-common/account-data/account-module/accountModuleHostPorts";
import { setAccountModuleHost } from "@ledgerhq/live-common/bridge/generic-coin-framework/account-module/shared";
import { setAccountModuleCurrencies } from "@ledgerhq/live-common/bridge/generic-coin-framework/account-module/config";
import { syncDetached } from "@ledgerhq/live-common/account-data/full-sync/syncDetached";
import {
  createFullSyncSource,
  type FullSyncHost,
} from "@ledgerhq/live-common/account-data/full-sync/createFullSyncSource";
import type { Account } from "@ledgerhq/types-live";
import { track } from "@shared/analytics";
import logger from "~/renderer/logger";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import { prepareCurrency } from "~/renderer/bridge/cache";
import { accountsSelector } from "~/renderer/reducers/accounts";
import {
  blacklistedTokenIdsSelector,
  confirmationsNbForCurrencySelector,
} from "~/renderer/reducers/settings";
import type { State } from "~/renderer/reducers";

const { selectAccountEntry, selectAccountUUIDs } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

/** What can observe the account data layer. `AccountDataRecorder` matches it structurally. */
export type AccountDataObserver = {
  readonly middleware: Middleware;
  instrument(sources: readonly AccountDataSource[]): AccountDataSource[];
};

const dynamicMiddleware = createDynamicMiddleware();
let observer: AccountDataObserver | undefined;

/** The taps the store and the sources are built with. */
export const accountDataTaps: {
  /** A `createDynamicMiddleware()` middleware: `configureStore` installs it. */
  readonly middleware: Middleware;
  /** Plugs an observer into the store and the sources. A second call is a no-op. */
  observe(observer: AccountDataObserver): void;
} = {
  middleware: dynamicMiddleware.middleware,
  observe: next => {
    if (observer) return;
    observer = next;
    dynamicMiddleware.addMiddleware(next.middleware);
  },
};

/** The readers `current()` holds once it holds any, else `readers`. */
function forwarded<T extends object>(readers: T, current: () => T | undefined): T {
  return new Proxy(readers, { get: (target, kind) => Reflect.get(current() ?? target, kind) });
}

/** The same sources, forwarding their reads to `observer.instrument(sources)` once observed. */
function tapped(sources: readonly AccountDataSource[]): readonly AccountDataSource[] {
  let instrumented: readonly AccountDataSource[] | undefined;
  const current = (index: number) => {
    if (observer) instrumented ??= observer.instrument(sources);
    return instrumented?.[index];
  };
  return sources.map((source, index) => ({
    ...source,
    read: source.read && forwarded(source.read, () => current(index)?.read),
    readBatch: source.readBatch && forwarded(source.readBatch, () => current(index)?.readBatch),
  }));
}

/** The app's account data sources, in rank order: for each account, the first that serves it answers. */
export function accountDataSources(
  getState: () => State,
  dispatch: (action: { type: string }) => unknown,
): readonly AccountDataSource[] {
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
      dispatch(updateAccountWithUpdater(accountId, updater)),
    blacklistedTokenIds,
    confirmationsNb: currency => confirmationsNbForCurrencySelector(getState(), { currency }),
    trackAnalytics: (event, properties) => void track(event, properties),
  };
  const isAccountModuleEnabled = () =>
    selectFeature(getState(), "accountModuleAccountSource")?.enabled === true;
  setAccountModuleCurrencies(() => {
    const flag = selectFeature(getState(), "accountModuleAccountSource");
    return flag?.enabled ? (flag.params?.currencies ?? []) : [];
  });
  const memoryStores = createMemoryAccountStores();
  const reduxStores = createReduxAccountStores({
    getState: () => getState().accountModuleData,
    dispatch,
  });
  const accountModuleHost = createAccountModuleHost({
    ports: accountModuleHostPorts(),
    storesOf: accountUUID => (isAccountModuleEnabled() ? reduxStores : memoryStores)(accountUUID),
    blacklistedTokenIds,
    isEnabled: isAccountModuleEnabled,
  });
  setAccountModuleHost(accountModuleHost);
  return tapped([
    withCountervalues(createCoinModuleSource(accountModuleHost), countervalues),
    withCountervalues(createFullSyncSource(fullSyncHost), countervalues),
  ]);
}

/** Keeps `accountEntries` in step with the legacy accounts. */
export function connectAccounts(
  store: AccountsReduxStore<State> & AccountModuleDataReduxStore<State>,
) {
  const disconnectAccountModuleData = connectAccountModuleData(store, selectAccountUUIDs);
  const disconnectAccounts = connectAccountsStore(store, {
    selectLegacyAccounts: accountsSelector,
    toDescriptor: fromLegacyAccount,
    onError: error => logger.critical(error, "Account left out of the accounts slice"),
  });
  return () => {
    disconnectAccounts();
    disconnectAccountModuleData();
  };
}

/** Account discovery on the Device Intent session, with the legacy scan rules: UI reaches account data only through this file. */
export { deriveOnSession } from "@ledgerhq/live-common/account-data/discovery/deriveOnSession";
export { legacyScanRules } from "@ledgerhq/live-common/account-data/discovery/legacyScanRules";
export {
  completeOnSession,
  needsCompletion,
} from "@ledgerhq/live-common/account-data/discovery/completeOnSession";

/** Syncs each discovered account with its context, adds those the store does not hold yet, then throws if any sync failed. */
export function addDiscoveredAccounts(
  accounts: readonly DiscoveredAccountToAdd<AccountDescriptor>[],
  getState: () => State,
  dispatch: (action: { type: string }) => unknown,
): Promise<void> {
  const syncOptions = {
    prepareCurrency,
    blacklistedTokenIds: blacklistedTokenIdsSelector(getState()),
  };
  return storeDiscoveredAccounts(accounts, {
    sync: ({ descriptor, context }) => syncDetached(descriptor, syncOptions, undefined, context),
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
