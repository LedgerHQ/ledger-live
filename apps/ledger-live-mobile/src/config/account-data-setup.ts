import type { AccountDataSource } from "@domain/api-account-data";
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
import { addAccountsAction, sameAccountIdentity } from "@ledgerhq/live-common/account/addAccounts";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { accountModuleHostPorts } from "@ledgerhq/live-common/account-data/account-module/accountModuleHostPorts";
import { setAccountModuleHost } from "@ledgerhq/live-common/bridge/generic-coin-framework/account-module/shared";
import { setAccountModuleCurrencies } from "@ledgerhq/live-common/bridge/generic-coin-framework/account-module/config";
import { syncDetached } from "@ledgerhq/live-common/account-data/full-sync/syncDetached";
import {
  createFullSyncSource,
  type FullSyncHost,
} from "@ledgerhq/live-common/account-data/full-sync/createFullSyncSource";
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

const { selectAccountEntry, selectAccountUUIDs } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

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
      dispatch(updateAccountWithUpdater({ accountId, updater })),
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
  return [
    withCountervalues(createCoinModuleSource(accountModuleHost), countervalues),
    withCountervalues(createFullSyncSource(fullSyncHost), countervalues),
  ];
}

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

/** Keeps `accountEntries` in step with the legacy accounts. */
export function connectAccounts(
  store: AccountsReduxStore<State> & AccountModuleDataReduxStore<State>,
) {
  const disconnectAccountModuleData = connectAccountModuleData(store, selectAccountUUIDs);
  const disconnectAccounts = connectAccountsStore(store, {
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
  return () => {
    disconnectAccounts();
    disconnectAccountModuleData();
  };
}
