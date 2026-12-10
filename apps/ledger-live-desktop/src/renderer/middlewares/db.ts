/* eslint-disable consistent-return */
import { Middleware } from "@reduxjs/toolkit";
import throttle from "lodash/throttle";
import { setKey } from "~/renderer/storage";
import { postOnboardingSelector } from "@ledgerhq/live-common/postOnboarding/reducer";
import { actionTypePrefix as postOnboardingActionTypePrefix } from "@ledgerhq/live-common/postOnboarding/actions";
import { isActionWithType } from "./utils";

import { areSettingsLoaded } from "./../reducers/settings";
import {
  composeSavedSettings,
  savedSettingsChanged,
} from "LLD/features/Settings/persistence/savedSettingsSections";
import { State } from "../reducers";
import { Account, AccountUserData } from "@ledgerhq/types-live";
import {
  accountUserDataExportSelector,
  walletStateExportShouldDiffer,
  exportWalletState,
} from "~/renderer/reducers/wallet";
import {
  trustchainStoreActionTypePrefix,
  trustchainStoreSelector,
} from "@ledgerhq/ledger-key-ring-protocol/store";
import {
  importAgentIntentIdentity,
  isAgentIntentIdentityAction,
  selectPersistedAgentIntentIdentity,
  writeStoredAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
import { agentIntentIdentityStorage } from "~/renderer/agentIntentIdentityStorage";
import {
  cryptoAssetsApi,
  extractPersistedCALFromState,
  persistedCALContentEqual,
  type PersistedCAL,
} from "@domain/api-currency-token";

import { marketStoreSelector } from "../reducers/market";
import { marketBannerStoreSelector } from "../reducers/marketBanner";
import {
  LARGE_SCREEN_UPSELL_MODAL,
  persistedLargeScreenUpsellModalSelector,
} from "@features/flow-large-screen-upsell";
import { knownDevicesStoreSelector } from "../reducers/knownDevices";
import { exportIdentitiesForPersistence } from "@domain/entity-client-identity";
import { predictionsSlice } from "@domain/entity-predictions";
import { accountsPersistedStateChanged } from "@ledgerhq/live-common/account/index";
import { isPayAction, persistPayCard } from "./payPersistence";
import {
  receiveVerifyHintPersistedSelector,
  receiveVerifyHintSlice,
} from "@features/flow-receive/state";
import {
  accountAnalyticsIntroductionPersistedSelector,
  dismissAccountAnalyticsIntroduction,
  overrideAccountAnalyticsIntroductionEligibility,
  recordAccountAnalyticsIntroductionEligibility,
  resetAccountAnalyticsIntroduction,
} from "@features/flow-account-detail-analytics-notice/state";

let DB_MIDDLEWARE_ENABLED = true;

/** Used during hard reset (reset.ts): disable persist so we don't re-write app.json while clearing. */
export const disable = (ms = 1000) => {
  DB_MIDDLEWARE_ENABLED = false;
  saveCryptoAssetsCache.cancel();
  setTimeout(() => (DB_MIDDLEWARE_ENABLED = true), ms);
};

function accountsExportSelector(state: State) {
  const all: [Account, AccountUserData][] = [];
  for (const account of state.accounts) {
    const accountUserData = accountUserDataExportSelector(state.wallet, { account });
    if (accountUserData) {
      all.push([account, accountUserData]);
    }
  }
  return all;
}

// Throttled save for crypto assets cache (save at most once per 5 seconds)
// Only write when content actually changed to avoid redundant app.json resaves
// Hashes alone are saved too, so a changed hash that evicts every token also clears them on disk
let lastPersistedCryptoAssets: PersistedCAL | null = null;
const saveCryptoAssetsCache = throttle((state: State) => {
  try {
    const persistedData = extractPersistedCALFromState(state);
    if (
      (persistedData.tokens.length > 0 || persistedData.hashes !== undefined) &&
      !persistedCALContentEqual(lastPersistedCryptoAssets, persistedData)
    ) {
      setKey("app", "cryptoAssets", persistedData);
      lastPersistedCryptoAssets = persistedData;
    }
  } catch (e) {
    console.warn("crypto assets cache write failed:", e);
  }
}, 5000);

export const flushCryptoAssetsCache = () => saveCryptoAssetsCache.flush();

const DBMiddleware: Middleware<object, State> = store => next => action => {
  if (!isActionWithType(action)) {
    return next(action);
  }

  if (!DB_MIDDLEWARE_ENABLED) {
    return next(action);
  }

  if (action.type.startsWith(postOnboardingActionTypePrefix)) {
    const res = next(action);
    const state = store.getState();
    setKey("app", "postOnboarding", postOnboardingSelector(state));
    return res;
  }

  if (action.type.startsWith(trustchainStoreActionTypePrefix)) {
    const res = next(action);
    const state = store.getState();
    if (!state.application.isLocked) {
      setKey("app", "trustchain", trustchainStoreSelector(state));
    }
    return res;
  }

  if (isAgentIntentIdentityAction(action)) {
    const res = next(action);
    if (!importAgentIntentIdentity.match(action)) {
      void writeStoredAgentIntentIdentity(
        agentIntentIdentityStorage,
        selectPersistedAgentIntentIdentity(store.getState()),
      );
    }
    return res;
  }

  if (action.type.startsWith("MARKET")) {
    const oldState = store.getState();
    const res = next(action);
    const newState = store.getState();

    if (oldState.market !== newState.market) {
      setKey("app", "market", marketStoreSelector(newState));
    }
    // Some MARKET_* actions (e.g. MARKET_ADD_STARRED_COINS) are handled by the
    // settings reducer, so settings persistence must also run on this branch.
    if (areSettingsLoaded(newState) && savedSettingsChanged(oldState, newState)) {
      setKey("app", "settings", composeSavedSettings(newState));
    }

    return res;
  }

  if (action.type.startsWith("marketBanner/")) {
    const oldState = store.getState();
    const res = next(action);
    const newState = store.getState();

    if (oldState.marketBanner !== newState.marketBanner) {
      setKey("app", "marketBanner", marketBannerStoreSelector(newState));
    }

    return res;
  }

  if (action.type.startsWith(`${predictionsSlice.name}/`)) {
    const oldState = store.getState();
    const res = next(action);
    const newState = store.getState();

    if (oldState.predictions !== newState.predictions) {
      setKey("app", "predictions", newState.predictions);
    }

    return res;
  }

  if (action.type.startsWith(`${LARGE_SCREEN_UPSELL_MODAL}/`)) {
    const res = next(action);
    const state = store.getState();
    setKey("app", LARGE_SCREEN_UPSELL_MODAL, persistedLargeScreenUpsellModalSelector(state));
    return res;
  }

  if (action.type.startsWith(`${receiveVerifyHintSlice.name}/`)) {
    const res = next(action);
    setKey("app", "receiveVerifyHint", receiveVerifyHintPersistedSelector(store.getState()));
    return res;
  }

  if (isPayAction(action.type)) {
    const res = next(action);
    persistPayCard(store.getState());
    return res;
  }

  if (action.type.startsWith(`${cryptoAssetsApi.reducerPath}/`)) {
    const res = next(action);
    const state = store.getState();
    saveCryptoAssetsCache(state);
    return res;
  }

  const oldState = store.getState();
  const res = next(action);
  const newState = store.getState();

  if (
    (dismissAccountAnalyticsIntroduction.match(action) ||
      resetAccountAnalyticsIntroduction.match(action) ||
      recordAccountAnalyticsIntroductionEligibility.match(action) ||
      overrideAccountAnalyticsIntroductionEligibility.match(action)) &&
    oldState.accountAnalyticsIntroduction !== newState.accountAnalyticsIntroduction
  ) {
    setKey(
      "app",
      "accountAnalyticsIntroduction",
      accountAnalyticsIntroductionPersistedSelector(newState),
    );
  }

  // NB Prevent write attempts when the app is locked.
  if (!oldState.application.isLocked || action.type === "APPLICATION_SET_DATA") {
    if (areSettingsLoaded(newState) && savedSettingsChanged(oldState, newState)) {
      setKey("app", "settings", composeSavedSettings(newState));
    }

    if (oldState.wallet && walletStateExportShouldDiffer(oldState, newState)) {
      setKey("app", "wallet", exportWalletState(newState));
    }

    if (accountsPersistedStateChanged(oldState.accounts, newState.accounts)) {
      setKey("app", "accounts", accountsExportSelector(newState));
    }
  }

  if (oldState.identities !== newState.identities) {
    const persisted = exportIdentitiesForPersistence(newState.identities);
    setKey("app", "identities", persisted);
  }

  if (oldState.history !== newState.history) {
    setKey("app", "history", newState.history);
  }

  if (oldState.knownDevices !== newState.knownDevices) {
    setKey("app", "knownDevices", knownDevicesStoreSelector(newState));
  }

  if (
    oldState.featureFlags.overrides !== newState.featureFlags.overrides ||
    oldState.featureFlags.bannerVisible !== newState.featureFlags.bannerVisible
  ) {
    setKey("app", "featureFlags", {
      overrides: newState.featureFlags.overrides,
      bannerVisible: newState.featureFlags.bannerVisible,
    });
  }

  if (oldState.liveConfigOverrides.overrides !== newState.liveConfigOverrides.overrides) {
    setKey("app", "coinConfigOverrides", {
      overrides: newState.liveConfigOverrides.overrides,
    });
  }

  return res;
};

export default DBMiddleware;
