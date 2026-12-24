import {
  createDynamicMiddleware,
  type Middleware,
  type ThunkDispatch,
  type UnknownAction,
} from "@reduxjs/toolkit";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import {
  addDiscoveredAccounts as storeDiscoveredAccounts,
  type DiscoveredAccountToAdd,
} from "@features/platform-account-add";
import { getAccountDataRuntime, type AccountDataSource } from "@domain/api-account-data";
import type { AccountAssetBalance } from "@domain/entity-account-balance";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { withCountervalues, type CountervaluesHost } from "@domain/api-market-countervalues";
import {
  accountsSlice,
  connectAccountsStore,
  type AccountsReduxStore,
} from "@domain/entity-account";
import { createCoinModuleSource } from "@features/platform-account-source-coin-module";
import { countervaluesStateSelector } from "@features/platform-market-countervalues";
import { selectFeature } from "@shared/feature-flags";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { addAccountsAction, sameAccountIdentity } from "@ledgerhq/live-common/account/addAccounts";
import { createCoinModuleHost } from "@ledgerhq/live-common/account-data/coin-module/createCoinModuleHost";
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
import { accountsSelector, type AccountsState } from "~/renderer/reducers/accounts";
import {
  blacklistedTokenIdsSelector,
  confirmationsNbForCurrencySelector,
} from "~/renderer/reducers/settings";
import type { State } from "~/renderer/reducers";

const { selectAccountEntry } = accountsSlice.getSelectors((state: State) => state.accountEntries);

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
      dispatch(updateAccountWithUpdater(accountId, updater)),
    blacklistedTokenIds,
    confirmationsNb: currency => confirmationsNbForCurrencySelector(getState(), { currency }),
    trackAnalytics: (event, properties) => void track(event, properties),
  };
  return tapped([
    withCountervalues(
      createCoinModuleSource(createCoinModuleHost({ blacklistedTokenIds })),
      countervalues,
    ),
    withCountervalues(createFullSyncSource(fullSyncHost), countervalues),
  ]);
}

/** Keeps `accountEntries` in step with the legacy accounts. */
export function connectAccounts(store: AccountsReduxStore<{ accounts: AccountsState }>) {
  return connectAccountsStore(store, {
    selectLegacyAccounts: accountsSelector,
    toDescriptor: fromLegacyAccount,
    onError: error => logger.critical(error, "Account left out of the accounts slice"),
  });
}

/** Account discovery on the Device Intent session, with the legacy scan rules: UI reaches account data only through this file. */
export { deriveOnSession } from "@ledgerhq/live-common/account-data/discovery/deriveOnSession";
export { legacyScanRules } from "@ledgerhq/live-common/account-data/discovery/legacyScanRules";
export {
  completeOnSession,
  needsCompletion,
} from "@ledgerhq/live-common/account-data/discovery/completeOnSession";

/** Syncs each discovered account with its context unless `synced` already holds it, adds those the store does not hold yet, then throws if any sync failed. */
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

/** The balances of a discovered account, asked to the ranked account data sources: the account need not be held yet. */
export function readDiscoveredBalances(
  descriptor: AccountDescriptor,
  dispatch: ThunkDispatch<unknown, unknown, UnknownAction>,
  signal: AbortSignal,
): Promise<readonly AccountAssetBalance[]> {
  return dispatch((_dispatch, _getState, extra) =>
    getAccountDataRuntime(extra).router.read("balance", descriptor, { signal }),
  ).then(({ data }) => data);
}

/** The address and native balance of a discovered account. One whose key is not its receive address takes a detached sync for both. */
export function readDiscoveredAccount(
  descriptor: AccountDescriptor,
  getState: () => State,
  dispatch: ThunkDispatch<unknown, unknown, UnknownAction>,
  signal: AbortSignal,
): Promise<{ address: string; balance: string }> {
  return dispatch((_dispatch, _getState, extra) =>
    getAccountDataRuntime(extra).router.read("receive", descriptor, { signal }),
  ).then(
    async ({ data: { address } }) => {
      const [native] = await readDiscoveredBalances(descriptor, dispatch, signal);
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

/** Syncs each selected account without adding it: the legacy accounts a family modal takes over before it adds them. */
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
