import { readTokenById } from "@features/platform-currencies";
import Config from "react-native-config";
import RNRestart from "react-native-restart";
import { configureStore, type StoreEnhancer } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { createAppConfigMiddleware } from "@shared/app-config";
import { createLiveConfigOverridesMiddleware } from "@shared/live-config-overrides";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import reducers from "~/reducers";
import { subscribeToNetworkState } from "@shared/network-status";
import { rebootMiddleware } from "~/middleware/rebootMiddleware";
import { rozeniteDevToolsEnhancer } from "@rozenite/redux-devtools-plugin";
import { apiServices, applyLlmRTKApiMiddlewares } from "~/context/rtkQueryApi";
import { setupCryptoAssetsStore, setupRateLookups } from "~/config/bridge-setup";
import { setSwapQuotesStore } from "@ledgerhq/live-common/wallet-api/Exchange/quotes/state-manager/store";
import { connectRecentAddressesStore } from "@domain/entity-recent-addresses";
import { syncFirmwareDistributionSalt } from "@ledgerhq/live-dmk-shared";
import { setFirmwareDistributionSalt } from "@ledgerhq/live-dmk-mobile";
import { setIdentitiesStore } from "@ledgerhq/live-common/device/firmwareDistributionSalt";
import { recentAddressesSelector } from "~/reducers/wallet";
import { createIdentitiesSyncMiddleware } from "@domain/api-push-devices";
import { accountDataExtra } from "@domain/api-account-data";
import { keyRingRuntimeExtra } from "@features/platform-key-ring/store";
import { accountDataSources, connectAccounts } from "~/config/account-data-setup";
import { State } from "~/reducers/types";
import { canPushDeviceIdsSelector } from "~/reducers/settings";
import { getEnv } from "@shared/env";
import { cardApi } from "@shared/api-services";
import { configureCardSessionRenewal } from "@features/platform-card";
import { setSignedIn } from "@features/flow-pay-card-auth/state";
import { appConfig, appConfigSession } from "~/setup";
import { sleepingListener } from "./sleepingListener";
import { createMobileFeatureFlagsMiddleware } from "./middleware/feature-flags";
import { createMobileCountervaluesMiddleware } from "./middleware/countervalues";
import { createMobileAuthMiddleware } from "./middleware/auth";
import { devToolsSanitizers } from "./devToolsSanitizers";
import { createAgentIntentIdentityPersistence } from "./middleware/agentIntentIdentity";
import { saveAgentIntentIdentity } from "~/db";

const keyRing = keyRingRuntimeExtra({ getState: (): State => store.getState() });

export const store = configureStore({
  reducer: reducers,
  devTools: Config.DEBUG_RNDEBUGGER ? devToolsSanitizers : false,
  middleware: getDefaultMiddleware =>
    applyLlmRTKApiMiddlewares(
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
        thunk: {
          extraArgument: {
            ...accountDataExtra(
              accountDataSources(
                (): State => store.getState(),
                (action): unknown => store.dispatch(action),
                async (id): Promise<string | undefined> =>
                  (await readTokenById(store.dispatch, id))?.parentCurrencyId,
                (listener): (() => void) => store.subscribe(listener),
              ),
            ),
            ...apiServices.createExtra({ ledgerClientVersion: getEnv("LEDGER_CLIENT_VERSION") }),
            ...keyRing,
          },
        },
      }),
    )
      .concat(createMobileAuthMiddleware(appConfig, keyRing.keyRingRuntime))
      .concat(rebootMiddleware)
      .concat(
        createIdentitiesSyncMiddleware({
          pushDevicesServiceUrl: getEnv("PUSH_DEVICES_SERVICE_URL").trim(),
          getIdentitiesState: (state: State) => state.identities,
          getAnalyticsConsent: canPushDeviceIdsSelector,
        }),
      )
      .concat(
        createAppConfigMiddleware({ session: appConfigSession, reload: () => RNRestart.restart() }),
      )
      .concat(createMobileFeatureFlagsMiddleware())
      .concat(
        createLiveConfigOverridesMiddleware({
          applyOverrides: overrides => LiveConfig.setAllOverrides(overrides),
        }),
      )
      .concat(sleepingListener.middleware)
      .concat(createMobileCountervaluesMiddleware())
      .concat(createAgentIntentIdentityPersistence(saveAgentIntentIdentity)),

  enhancers: getDefaultEnhancers => {
    const enhancers = getDefaultEnhancers();
    // Type assertion needed due to Redux version compatibility types between v4 and v5
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    return enhancers.concat(rozeniteDevToolsEnhancer(devToolsSanitizers) as StoreEnhancer);
  },
});

export type StoreType = typeof store;
export type AppDispatch = typeof store.dispatch;

configureCardSessionRenewal({
  dispatch: store.dispatch,
  onCardSessionEnded: () => {
    store.dispatch(setSignedIn(false));
    setTimeout(() => store.dispatch(cardApi.util.resetApiState()), 0);
  },
});

setupListeners(store.dispatch, (dispatch, { onOnline, onOffline }) =>
  subscribeToNetworkState(state => {
    if (state.isConnected) {
      dispatch(onOnline());
    } else {
      dispatch(onOffline());
    }
  }),
);
connectRecentAddressesStore(store, recentAddressesSelector);
connectAccounts(store);
setupCryptoAssetsStore(store);
setupRateLookups();
setSwapQuotesStore(store.dispatch);
syncFirmwareDistributionSalt(store, setFirmwareDistributionSalt);
setIdentitiesStore(store);
