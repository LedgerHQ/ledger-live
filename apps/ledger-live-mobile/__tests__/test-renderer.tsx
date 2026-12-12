import { BottomSheetModalProvider } from "@ledgerhq/lumen-ui-rnative";
import { contactsInitialState } from "@domain/entity-contact";
import { payCardBalanceInitialState } from "@features/flow-pay-balance/state";
import { payCardFeatureTourInitialState } from "@features/flow-pay-feature-tour/state";
import { receiveVerifyHintInitialState } from "@features/flow-receive/state";
import { initialIdentitiesState } from "@domain/entity-client-identity";
import { keyRingInitialState, type KeyRingState } from "@domain/entity-key-ring";
import { keyRingRuntimeExtra } from "@features/platform-key-ring/store";
import { ledgerSyncBackendsExtra } from "@features/platform-ledger-sync";
import { readOnlyConfigStorage } from "@shared/app-config";
import { appConfig } from "~/setup";
import { loadAppConfig } from "~/setup/load";
import { initialState as POST_ONBOARDING_INITIAL_STATE } from "@ledgerhq/live-common/postOnboarding/reducer";
import { countervaluesInitialState as COUNTERVALUES_INITIAL_STATE } from "@features/platform-market-countervalues";
import type { CountervaluesSettings } from "@domain/entity-market-countervalues";
import { INITIAL_STATE as WALLET_INITIAL_STATE } from "~/reducers/wallet";
import { createMobileCountervaluesMiddleware } from "~/state-manager/middleware/countervalues";
import { NavigationContainer, type InitialState } from "@react-navigation/native";
import { configureStore } from "@reduxjs/toolkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RenderOptions,
  render as rntlRender,
  renderHook as rntlRenderHook,
  userEvent,
} from "@testing-library/react-native";
import QueuedBottomSheetsProvider from "LLM/components/QueuedDrawer/QueuedBottomSheetsProvider";
import React from "react";
import { I18nextProvider } from "react-i18next";
import { I18nProvider } from "@shared/i18n";
import { Provider } from "react-redux";
import { AnalyticsContextProvider } from "~/analytics/AnalyticsContext";
import { i18n } from "~/context/Locale";
import reducers from "~/reducers";
import { INITIAL_STATE as ACCOUNTS_INITIAL_STATE } from "~/reducers/accounts";
import { INITIAL_STATE as APP_STATE_INITIAL_STATE } from "~/reducers/appstate";
import { INITIAL_STATE as BLE_INITIAL_STATE } from "~/reducers/ble";
import { INITIAL_STATE as BORROW_INITIAL_STATE } from "~/reducers/borrow";
import { INITIAL_STATE as CURRENCY_REGION_RESTRICTED_DRAWER_INITIAL_STATE } from "~/reducers/currencyRegionRestrictedDrawer";
import { INITIAL_STATE as DYNAMIC_CONTENT_INITIAL_STATE } from "~/reducers/dynamicContent";
import { INITIAL_STATE as EARN_INITIAL_STATE } from "~/reducers/earn";
import { INITIAL_STATE as IN_VIEW_INITIAL_STATE } from "~/reducers/inView";
import { LARGE_MOVER_INITIAL_STATE } from "~/reducers/largeMover";
import { INITIAL_STATE as MARKET_INITIAL_STATE } from "~/reducers/market";
import { INITIAL_STATE as MODULAR_DRAWER_INITIAL_STATE } from "~/reducers/modularDrawer";
import { INITIAL_STATE as NOTIFICATIONS_INITIAL_STATE } from "~/reducers/notifications";
import { INITIAL_STATE as POST_ONBOARDING_HUB_DRAWER_INITIAL_STATE } from "~/reducers/postOnboardingHubDrawer";
import { INITIAL_STATE as PROTECT_INITIAL_STATE } from "~/reducers/protect";
import { INITIAL_STATE as RATINGS_INITIAL_STATE } from "~/reducers/ratings";
import { INITIAL_STATE as RECEIVE_OPTIONS_DRAWER_INITIAL_STATE } from "~/reducers/receiveOptionsDrawer";
import { INITIAL_STATE as REBORN_BUY_DEVICE_DRAWER_INITIAL_STATE } from "~/reducers/rebornBuyDeviceDrawer";
import { INITIAL_STATE as TRANSFER_DRAWER_INITIAL_STATE } from "~/reducers/transferDrawer";
import { deviceOsUpdateInitialState } from "@domain/entity-device-os-update";
import {
  INITIAL_STATE as SETTINGS_INITIAL_STATE,
  initialSettingsLanguageState,
} from "~/reducers/settings";
import { settingsAssetManagementInitialState } from "@domain/entity-settings-asset-management";
import { settingsNotificationsInitialState } from "@domain/entity-settings-notifications";
import { settingsCurrencyInitialState } from "@features/platform-settings-currency";
import { settingsPrivacyInitialState } from "@features/platform-settings-privacy";
import { settingsThemeInitialState } from "@features/platform-settings-theme";
import { settingsSecurityInitialState } from "@domain/entity-settings-security";
import { INITIAL_STATE as TOASTS_INITIAL_STATE } from "~/reducers/toast";
import { State } from "~/reducers/types";
import { INITIAL_STATE as WALLET_CONNECT_INITIAL_STATE } from "~/reducers/walletconnect";
import { INITIAL_STATE as WALLETSYNC_INITIAL_STATE } from "~/reducers/walletSync";
import { INITIAL_STATE as AUTH_INITIAL_STATE } from "~/reducers/auth";
import { INITIAL_STATE as SEND_FLOW_INITIAL_STATE } from "~/reducers/sendFlow";
import { INITIAL_STATE as HISTORY_INITIAL_STATE } from "~/reducers/history";
import { INITIAL_STATE as PORTFOLIO_REFRESH_INITIAL_STATE } from "~/reducers/portfolioRefresh";
import { INITIAL_STATE as DEEPLINK_INSTALL_APP_INITIAL_STATE } from "~/reducers/deeplinkInstallApp";
import { INITIAL_STATE as RECOVER_STATE_INITIAL_STATE } from "~/reducers/recoverState";
import { FEATURE_FLAGS_INITIAL_STATE, FEATURE_FLAGS_DEFAULTS } from "@shared/feature-flags";
import type { FeatureId, Features, PartialFeatures, Feature } from "@shared/feature-flags";
import { getEnv } from "@shared/env";
import {
  calApiExtra,
  coinMarketCapApiExtra,
  cvsApiExtra,
  earnApiExtra,
} from "@shared/api-services";
import { LinkingProvider } from "@shared/linking";
import StyleProvider from "~/StyleProvider";
import CustomLiveAppProvider from "./CustomLiveAppProvider";
import { llmRtkApiInitialStates, applyLlmRTKApiMiddlewares } from "~/context/rtkQueryApi";
import { getEarnApiBaseUrl } from "~/config/earnService";

const INITIAL_STATE: State = {
  accounts: ACCOUNTS_INITIAL_STATE,
  appstate: APP_STATE_INITIAL_STATE,
  ble: BLE_INITIAL_STATE,
  borrow: BORROW_INITIAL_STATE,
  countervalues: COUNTERVALUES_INITIAL_STATE,
  countervaluesExtraSessionTracking: [],
  contacts: contactsInitialState,
  dynamicContent: DYNAMIC_CONTENT_INITIAL_STATE,
  earn: EARN_INITIAL_STATE,
  // Seed the boot-readiness gate as settled so tests mounting `WaitForAppReady` don't block.
  featureFlags: {
    ...FEATURE_FLAGS_INITIAL_STATE,
    remoteFlagsReady: true,
    cachedFlagsSettled: true,
  },
  history: HISTORY_INITIAL_STATE,
  identities: initialIdentitiesState,
  inView: IN_VIEW_INITIAL_STATE,
  largeMover: LARGE_MOVER_INITIAL_STATE,
  market: MARKET_INITIAL_STATE,
  modularDrawer: MODULAR_DRAWER_INITIAL_STATE,
  receiveOptionsDrawer: RECEIVE_OPTIONS_DRAWER_INITIAL_STATE,
  rebornBuyDeviceDrawer: REBORN_BUY_DEVICE_DRAWER_INITIAL_STATE,
  currencyRegionRestrictedDrawer: CURRENCY_REGION_RESTRICTED_DRAWER_INITIAL_STATE,
  transferDrawer: TRANSFER_DRAWER_INITIAL_STATE,
  deviceOsUpdate: deviceOsUpdateInitialState,
  notifications: NOTIFICATIONS_INITIAL_STATE,
  postOnboarding: POST_ONBOARDING_INITIAL_STATE,
  postOnboardingHubDrawer: POST_ONBOARDING_HUB_DRAWER_INITIAL_STATE,
  protect: PROTECT_INITIAL_STATE,
  ratings: RATINGS_INITIAL_STATE,
  payCardBalance: payCardBalanceInitialState,
  payCardFeatureTour: payCardFeatureTourInitialState,
  receiveVerifyHint: receiveVerifyHintInitialState,
  settings: SETTINGS_INITIAL_STATE,
  settingsSecurity: settingsSecurityInitialState,
  settingsTheme: settingsThemeInitialState,
  settingsLanguage: initialSettingsLanguageState(),
  settingsCurrency: settingsCurrencyInitialState,
  settingsPrivacy: settingsPrivacyInitialState,
  settingsNotifications: settingsNotificationsInitialState,
  settingsAssetManagement: settingsAssetManagementInitialState,
  toasts: TOASTS_INITIAL_STATE,
  trustchain: keyRingInitialState,
  wallet: WALLET_INITIAL_STATE,
  walletconnect: WALLET_CONNECT_INITIAL_STATE,
  walletSync: WALLETSYNC_INITIAL_STATE,
  auth: AUTH_INITIAL_STATE,
  sendFlow: SEND_FLOW_INITIAL_STATE,
  portfolioRefresh: PORTFOLIO_REFRESH_INITIAL_STATE,
  deeplinkInstallApp: DEEPLINK_INSTALL_APP_INITIAL_STATE,
  recoverState: RECOVER_STATE_INITIAL_STATE,
  ...llmRtkApiInitialStates,
};

/** The option of the `ledgerKeyRing` switch of the app config, as a build channel or the developer settings select it. */
type LedgerKeyRingOption = "prod" | "staging";

type ExtraOptions = RenderOptions & {
  overrideInitialState?: (state: State) => State;
  userEventOptions?: Parameters<typeof userEvent.setup>[0];
  navigationInitialState?: InitialState;
};

enum RenderType {
  DEFAULT = "default",
  HOOK = "hook",
}

type NavigationChildren = React.ComponentProps<typeof NavigationContainer>["children"];
type WrapperProps = { children?: NavigationChildren };

function createStore({
  overrideInitialState,
  ledgerKeyRing,
}: {
  overrideInitialState: (state: State) => State;
  ledgerKeyRing?: LedgerKeyRingOption;
}) {
  const { trustchainApiBaseUrl, cloudSyncApiBaseUrl } = ledgerKeyRing
    ? loadAppConfig(
        {
          selections: readOnlyConfigStorage(() => ({ ledgerKeyRing })),
          devValues: readOnlyConfigStorage(() => ({})),
        },
        "prod",
      ).config
    : appConfig;
  const transformed = overrideInitialState(INITIAL_STATE);
  // Mirror the slice's resolution chain (override > default) so tests that mutate
  // `featureFlags.overrides` directly (custom helpers, ad-hoc state shaping) get a
  // `resolved` consistent with their overrides — the Redux-backed `useFeature` reads
  // from `resolved`, not `overrides`. `withFlagOverrides` already does this; this
  // safety net covers everything else.
  const state: State = {
    ...transformed,
    featureFlags: {
      ...transformed.featureFlags,
      resolved: {
        ...FEATURE_FLAGS_DEFAULTS,
        ...Object.fromEntries(
          Object.entries(transformed.featureFlags.overrides).filter(([, v]) => v !== undefined),
        ),
      } as Features,
    },
  };

  const keyRing = keyRingRuntimeExtra({
    getState: (): { trustchain: KeyRingState } => store.getState(),
  });
  const store = configureStore({
    reducer: reducers,
    middleware: getDefaultMiddleware =>
      applyLlmRTKApiMiddlewares(
        getDefaultMiddleware({
          serializableCheck: false,
          immutableCheck: false,
          thunk: {
            extraArgument: {
              ...calApiExtra({
                calServiceUrl: getEnv("CAL_SERVICE_URL"),
                ledgerClientVersion: getEnv("LEDGER_CLIENT_VERSION"),
              }),
              ...cvsApiExtra({
                getCountervaluesServiceUrl: () => getEnv("LEDGER_COUNTERVALUES_API"),
              }),
              ...coinMarketCapApiExtra({ coinMarketCapApiUrl: getEnv("CMC_API_URL") }),
              ...earnApiExtra({ earnApiBaseUrl: getEarnApiBaseUrl() }),
              ...keyRing,
              ...ledgerSyncBackendsExtra({
                keyRingApiBaseUrl: trustchainApiBaseUrl,
                cloudSyncApiBaseUrl,
              }),
            },
          },
        }),
        // Installed as in the app, and inert: no test starts it unless it dispatches the start.
      ).concat(createMobileCountervaluesMiddleware()),
    preloadedState: state,
    devTools: false,
  });
  return store;
}

export type ReduxStore = ReturnType<typeof createStore>;

export { createStore };

export function withReadOnlyDisabled(state: State): State {
  return {
    ...state,
    settings: { ...state.settings, readOnlyModeEnabled: false },
  };
}

type LooseFlagOverrides = {
  [K in FeatureId]?: {
    enabled?: boolean;
    params?: Features[K] extends { params?: infer P } ? Partial<NonNullable<P>> : never;
  };
};

/**
 * Returns a state transformer that applies partial feature flag overrides,
 * merging with FEATURE_FLAGS_DEFAULTS to satisfy the strict PartialFeatures type.
 *
 * @example
 * renderHook(hook, { overrideInitialState: withFlagOverrides({ lwmWallet40: { enabled: true } }) })
 */
function withFlagOverrides(
  flags: LooseFlagOverrides,
  baseTransform?: (state: State) => State,
): (state: State) => State {
  return (state: State): State => {
    const base = baseTransform ? baseTransform(state) : state;
    const merged: Record<string, Feature> = {};
    for (const key of Object.keys(flags) as FeatureId[]) {
      const override = flags[key];
      const def = FEATURE_FLAGS_DEFAULTS[key] ?? { enabled: false };
      merged[key] = {
        ...def,
        ...(override?.enabled !== undefined && { enabled: override.enabled }),
        ...(override?.params !== undefined && {
          params: {
            ...((def as Record<string, unknown>)["params"] as Record<string, unknown> | undefined),
            ...override.params,
          },
        }),
      };
    }
    return {
      ...base,
      featureFlags: {
        ...base.featureFlags,
        overrides: {
          ...base.featureFlags.overrides,
          ...(merged as unknown as PartialFeatures),
        },
        // Mirror the slice's resolution chain (override > default) so hooks reading
        // from `resolved` see the override immediately, without needing an action dispatch.
        resolved: {
          ...base.featureFlags.resolved,
          ...merged,
        } as Features,
      },
    };
  };
}

// No tracking pairs and no polling: tests seed the rates they assert on.
export const countervaluesTestUserSettings: CountervaluesSettings = {
  trackingPairs: [],
  autofillGaps: true,
  refreshRate: 0,
  marketCapBatchingAfterRank: 0,
};

/**
 * Provides context providers for the application, conditionally including certain providers
 * based on the render type and feature flags.
 *
 * @param {Object} props - The properties for the Providers component.
 * @param {React.ReactNode} props.children - The child components to be wrapped by the providers.
 * @param {ReturnType<ReduxStore>} props.store - The Redux store instance.
 * @param {boolean} [props.withReactQuery=false] - Whether to include React Query's QueryClientProvider.
 * @param {boolean} [props.withLiveApp=false] - Whether to include the CustomLiveAppProvider.
 * @param {RenderType} [props.renderType=RenderType.DEFAULT] - The type of rendering context; determines which providers are included.
 * @returns {React.JSX.Element} A JSX element containing the necessary providers.
 */
function Providers({
  children,
  store,
  withReactQuery = false,
  withLiveApp = false,
  renderType = RenderType.DEFAULT,
  navigationInitialState,
}: {
  children: NavigationChildren;
  store: ReduxStore;
  withReactQuery?: boolean;
  withLiveApp?: boolean;
  renderType?: RenderType;
  navigationInitialState?: InitialState;
}): React.JSX.Element {
  // Custom live app provider
  const content = withLiveApp ? (
    <CustomLiveAppProvider>
      <NavigationContainer initialState={navigationInitialState}>{children}</NavigationContainer>
    </CustomLiveAppProvider>
  ) : (
    <NavigationContainer initialState={navigationInitialState}>{children}</NavigationContainer>
  );

  // Conditionally wraps content with additional providers unless using hook-based rendering
  const extraProviders =
    renderType === RenderType.HOOK ? (
      // For Hook-based rendering, add new providers here
      content
    ) : (
      // For default rendering, add new providers here
      <BottomSheetModalProvider>
        <QueuedBottomSheetsProvider>
          <AnalyticsContextProvider>{content}</AnalyticsContextProvider>
        </QueuedBottomSheetsProvider>
      </BottomSheetModalProvider>
    );

  // General Providers needed for all render types. i18n belongs here rather than in the
  // non-HOOK branch: `useI18n` throws instead of falling back, so a `renderHook` on any hook
  // reaching @shared/i18n would crash without a provider above it.
  let providers = (
    <I18nextProvider i18n={i18n}>
      <I18nProvider i18n={i18n}>
        <LinkingProvider config={{ openExternal: () => {} }}>
          <Provider store={store}>
            <StyleProvider selectedPalette="dark">{extraProviders}</StyleProvider>
          </Provider>
        </LinkingProvider>
      </I18nProvider>
    </I18nextProvider>
  );

  //if React Query is needed
  if (withReactQuery) {
    const queryClient = new QueryClient();
    providers = <QueryClientProvider client={queryClient}>{providers}</QueryClientProvider>;
  }

  return providers;
}

const customRender = (
  ui: Parameters<typeof rntlRender>[0],
  {
    overrideInitialState: overrideInitialState = state => state,
    userEventOptions = {},
    navigationInitialState,
    ...renderOptions
  }: ExtraOptions = {},
) => {
  const store = createStore({
    overrideInitialState,
  });

  const ProvidersWrapper = ({ children }: WrapperProps): React.JSX.Element => {
    return (
      <Providers navigationInitialState={navigationInitialState} store={store}>
        {children}
      </Providers>
    );
  };

  return {
    store,
    user: userEvent.setup(userEventOptions),
    ...rntlRender(ui, { wrapper: ProvidersWrapper, ...renderOptions }),
  };
};

const renderWithReactQuery = (
  ui: Parameters<typeof rntlRender>[0],
  {
    overrideInitialState: overrideInitialState = state => state,
    userEventOptions = {},
    navigationInitialState,
    ...renderOptions
  }: ExtraOptions = {},
) => {
  const store = createStore({
    overrideInitialState,
  });

  const ProvidersWrapper = ({ children }: WrapperProps): React.JSX.Element => {
    return (
      <Providers navigationInitialState={navigationInitialState} store={store} withReactQuery>
        {children}
      </Providers>
    );
  };

  return {
    store,
    user: userEvent.setup(userEventOptions),
    ...rntlRender(ui, { wrapper: ProvidersWrapper, ...renderOptions }),
  };
};

const customRenderHook = <Result,>(
  hook: () => Result,
  {
    overrideInitialState: overrideInitialState = state => state,
    ledgerKeyRing,
    innerWrapper,
    ...renderOptions
  }: ExtraOptions & {
    /**
     * Optional wrapper rendered INSIDE the test-renderer `Providers`. Use this
     * to inject feature-scoped React Contexts (e.g. local providers a
     * ViewModel hook depends on) while keeping Redux / Theme / Navigation
     * from the test renderer.
     */
    innerWrapper?: React.ComponentType<{ children?: React.ReactNode }>;
    /** Selects the Ledger Sync backends of the store, as the app config does. Omitted: the ones of this session. */
    ledgerKeyRing?: LedgerKeyRingOption;
  } = {},
) => {
  const store = createStore({
    overrideInitialState,
    ledgerKeyRing,
  });
  const ProvidersWrapper = ({ children }: WrapperProps): React.JSX.Element => {
    const inner = innerWrapper ? React.createElement(innerWrapper, undefined, children) : children;
    return (
      <Providers store={store} renderType={RenderType.HOOK}>
        {inner}
      </Providers>
    );
  };

  return { store, ...rntlRenderHook(hook, { wrapper: ProvidersWrapper, ...renderOptions }) };
};

const customRenderHookWithLiveAppProvider = <Result,>(
  hook: () => Result,
  {
    overrideInitialState: overrideInitialState = state => state,
    ...renderOptions
  }: ExtraOptions = {},
) => {
  const store = createStore({
    overrideInitialState,
  });

  const ProvidersWrapper = ({ children }: WrapperProps): React.JSX.Element => {
    return (
      <Providers store={store} renderType={RenderType.HOOK} withLiveApp>
        {children}
      </Providers>
    );
  };

  return { store, ...rntlRenderHook(hook, { wrapper: ProvidersWrapper, ...renderOptions }) };
};

export const LONG_TIMEOUT = 30000;

// re-export everything
export * from "@testing-library/react-native";

// override render method
export {
  customRenderHookWithLiveAppProvider,
  customRender as render,
  customRenderHook as renderHook,
  renderWithReactQuery,
  withFlagOverrides,
};
