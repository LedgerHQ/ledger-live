import { track } from "@shared/analytics";
import React, { useMemo, useEffect, useRef } from "react";
import { useSelector, useDispatch, useStore } from "~/context/hooks";
import { Linking, View, StyleSheet } from "react-native";
import {
  getStateFromPath,
  LinkingOptions,
  NavigationContainer,
  NavigationState,
  PartialState,
} from "@react-navigation/native";
import Config from "react-native-config";
import { useRemoteLiveAppContext } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppContext } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { useFeature } from "@features/platform-feature-flags";
import Braze from "@braze/react-native-sdk";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { accountsSelector } from "~/reducers/accounts";
import { hasCompletedOnboardingSelector, readOnlyModeEnabledSelector } from "~/reducers/settings";
import { store } from "~/state-manager/configureStore";
import { navigationRef, isReadyRef } from "../rootnavigation";
import { ScreenName, NavigatorName } from "~/const";
import { CONTACTS_DEEP_LINK_PATH } from "./deeplinks/contactsDeepLink";
import { PAY_TAB_DEEP_LINK_PATH } from "./deeplinks/payTabDeepLink";
import { setWallectConnectUri } from "~/actions/walletconnect";
import { useGeneralTermsAccepted } from "~/logic/terms";
import { lightTheme, darkTheme, Theme } from "../colors";
import {
  makeSetEarnInfoModalAction,
  makeSetEarnMenuModalAction,
  makeSetEarnProtocolInfoModalAction,
} from "~/actions/earn";
import { blockPasswordLock } from "../actions/appstate";
import { handleModularDrawerDeeplink } from "LLM/features/ModularDrawer";
import { isValidInstallApp } from "LLM/features/DeeplinkInstallApp";
import { openDeeplinkInstallAppDrawer } from "~/actions/deeplinkInstallApp";
import { logLastStartupEvents } from "LLM/utils/logLastStartupEvents";
import { logStartupEvent } from "LLM/utils/logStartupTime";
import { STARTUP_EVENTS } from "LLM/utils/resolveStartupEvents";

const TRACKING_EVENT = "deeplink_clicked";
import {
  validateEarnAction,
  validateEarnInfoModal,
  validateEarnMenuModal,
  logSecurityEvent,
  EarnDeeplinkAction,
  validateEarnDepositScreen,
  validateLargeMoverLedgerIds,
} from "./deeplinks/validation";
import { handleWallet40Deeplink } from "./deeplinks/handleWallet40Deeplink";
import {
  AGENT_INTENT_DEEP_LINK_PATH,
  handleAgentIntentDeeplink,
} from "./deeplinks/handleAgentIntentDeeplink";
import { selectCanUseAgentIntentApi } from "LLM/features/AgentIntent/identity/selectCanUseAgentIntentApi";
import { resolveMarketOrAssetDeeplinkIntent } from "./deeplinks/resolveMarketOrAssetDeeplinkIntent";
import { handleMarketBannerDeeplink } from "./deeplinks/handleMarketBannerDeeplink";
import { handleAccountDeeplink } from "./deeplinks/handleAccountDeeplink";
import { handleAssetDetailDeeplink } from "./deeplinks/handleAssetDetailDeeplink";
import { handleGenericAwarenessModalDeeplink } from "./deeplinks/handleGenericAwarenessModalDeeplink";
import { handleProductTourDeeplink } from "./deeplinks/handleProductTourDeeplink";
import { handleBackupHubDeeplink } from "./deeplinks/handleBackupHubDeeplink";
import { getProxyURL, isWalletConnectUrl } from "./deeplinks/getProxyURL";
import { handleLiveAppDeeplink } from "./deeplinks/handleLiveAppDeeplink";
import { getBorrowDeeplinkPath } from "./deeplinks/getBorrowDeeplinkPath";
import { parseDeeplinkPath } from "./deeplinks/parseDeeplinkPath";
import { SplashScreenHandle } from "LLM/features/LaunchScreen/SplashScreenHandle";
import { useDeeplinkDrawerCleanup } from "./deeplinks/useDeeplinkDrawerCleanup";
import { getActionFromAssetDetailDeeplinkState } from "LLM/features/AssetDetail/utils/getActionFromAssetDetailDeeplinkState";

const themes: {
  [key: string]: Theme;
} = {
  light: lightTheme,
  dark: darkTheme,
};

const SPLASH_SCREEN_BACKGROUND_COLOR = "#18171A";
const styles = StyleSheet.create({
  appBackground: {
    flex: 1,
    backgroundColor: SPLASH_SCREEN_BACKGROUND_COLOR,
  },
});

function handleStartComplete() {
  logLastStartupEvents(STARTUP_EVENTS.NAV_READY);
}

function isWalletConnectLink(url: string) {
  return (
    isWalletConnectUrl(url) ||
    url.startsWith("ledgerwallet://wc") ||
    url.startsWith("ledgerlive://wc") ||
    url.startsWith("https://ledger.com/wc")
  );
}

const SYNC_ONBOARDING_DEEP_LINK_PATH = "sync-onboarding";

const deviceOnboardingSyncScreenConfig = {
  [NavigatorName.DeviceOnboarding]: {
    screens: {
      [ScreenName.DeviceOnboardingConnect]: SYNC_ONBOARDING_DEEP_LINK_PATH,
    },
  },
};

export type LinkingOptionsParams = {
  isDeviceOnboardingEnabled?: boolean;
};

export type OnboardingLinkingOptionsParams = LinkingOptionsParams & {
  acceptedTermsOfUse: boolean;
};

// DeepLinking
export const linkingOptions = ({
  isDeviceOnboardingEnabled = false,
}: LinkingOptionsParams = {}) => ({
  async getInitialURL() {
    const url = await Linking.getInitialURL();
    if (url) {
      return url ? getProxyURL(url) : null;
    }
    const brazeUrl: string | null = await new Promise(resolve => {
      Braze.getInitialPushPayload(payload => resolve(payload?.url ?? null));
    });
    return brazeUrl ? getProxyURL(brazeUrl) : null;
  },

  prefixes: [
    "ledgerwallet://",
    "ledgerlive://",
    "https://ledger.com",
    // FIXME: We will be fixing the universal links in this epic : https://ledgerhq.atlassian.net/browse/LIVE-14732
    /**
     * Adjust universal links attached to iOS Bundle ID com.ledger.live
     * (local debug, prod & nightly builds)
     * (https://r354.adj.st/.well-known/apple-app-site-association)
     * (https://ledger.go.link/.well-known/apple-app-site-association)
     *
     * to use these universal links, add this query parameter to the URL: adj_t=r1guxhk
     *  */
    "https://r354.adj.st",
    "https://ledger.go.link",
    /**
     * Adjust universal links attached to iOS Bundle ID com.ledger.live.debug
     * (https://a4wc.adj.st/.well-known/apple-app-site-association)
     * (https://ledger-debug.go.link/.well-known/apple-app-site-association)
     *
     * to use these universal links, add this query parameter to the URL: adj_t=f1vrzvp
     *  */
    "https://a4wc.adj.st",
    "https://ledger-debug.go.link",
    /**
     * Adjust universal links attached to iOS Bundle ID com.ledger.live.dev
     * (staging builds)
     * (https://fvsc.adj.st/.well-known/apple-app-site-association)
     * (https://ledger-staging.go.link/.well-known/apple-app-site-association)
     *
     * to use these universal links, add this query parameter to the URL: adj_t=p72sbdr
     *  */
    "https://fvsc.adj.st",
    "https://ledger-staging.go.link",
  ],
  config: {
    ...(isDeviceOnboardingEnabled ? { initialRouteName: NavigatorName.Base } : {}),
    screens: {
      ...(isDeviceOnboardingEnabled ? deviceOnboardingSyncScreenConfig : {}),
      [NavigatorName.Base]: {
        initialRouteName: NavigatorName.Main,
        screens: {
          [NavigatorName.WalletConnect]: {
            screens: {
              /**
               * @params ?uri: string
               * ie: "ledgerlive://wc?uri=wc:00e46b69-d0cc-4b3e-b6a2-cee442f97188@1?bridge=https%3A%2F%2Fbridge.walletconnect.org&key=91303dedf64285cbbaf9120f6e9d160a5c8aa3deb67017a3874cd272323f48ae
               */
              [ScreenName.WalletConnectConnect]: "wc",
            },
          },

          [ScreenName.PostBuyDeviceScreen]: "hw-purchase-success",

          ...(!isDeviceOnboardingEnabled
            ? {
                [ScreenName.BleDevicePairingFlow]: SYNC_ONBOARDING_DEEP_LINK_PATH,
              }
            : {}),

          [ScreenName.RedirectToOnboardingRecoverFlow]: "recover-restore-flow",

          [NavigatorName.AgentIntent]: {
            initialRouteName: ScreenName.AgentIntent,
            screens: {
              [ScreenName.AgentIntent]: AGENT_INTENT_DEEP_LINK_PATH,
              [ScreenName.AgentIntentRequest]: `${AGENT_INTENT_DEEP_LINK_PATH}/intents/:intentId`,
              [ScreenName.AgentIntentEnrollment]: `${AGENT_INTENT_DEEP_LINK_PATH}/agents/new`,
            },
          },

          [NavigatorName.Card]: {
            initialRouteName: ScreenName.Card,
            screens: {
              [ScreenName.Card]: "card",
            },
          },
          [ScreenName.Recover]: "recover/:platform",
          [NavigatorName.PostOnboarding]: {
            screens: {
              /**
               * ie: "ledgerlive://post-onboarding" will open the home page as the device parameter is not provided
               *
               * @params ?device: string
               * ie: "ledgerlive://post-onboarding?device=stax" will open post-onboarding for the stax device (it should be a device model id)
               *
               */
              [ScreenName.PostOnboardingDeeplinkHandler]: "post-onboarding",
            },
          },

          [NavigatorName.SendFunds]: {
            screens: {
              /**
               * @params ?currency: string
               * ie: "ledgerlive://send?currency=bitcoin" will open the prefilled search account in the send flow
               */
              [ScreenName.SendCoin]: "send",
            },
          },
          /**
           * ie: "ledgerlive://buy" -> will redirect to the main exchange page
           */
          [NavigatorName.Exchange]: {
            initialRouteName: "buy",
            screens: {
              [ScreenName.ExchangeBuy]: "buy/:currency?",
              [ScreenName.ExchangeSell]: "sell/:currency?",
            },
          },

          [NavigatorName.Settings]: {
            initialRouteName: ScreenName.SettingsScreen,
            screens: {
              /**
               * ie: "ledgerlive://settings/experimental" -> will redirect to the experimental settings panel
               */
              [ScreenName.SettingsScreen]: "settings",
              [ScreenName.GeneralSettings]: "settings/general",
              [ScreenName.AccountsSettings]: "settings/accounts",
              [ScreenName.AboutSettings]: "settings/about",
              [ScreenName.HelpSettings]: "settings/help",
              [ScreenName.ExperimentalSettings]: "settings/experimental",
              [ScreenName.DeveloperSettings]: "settings/developer",
              [ScreenName.NotificationsSettings]: "settings/notifications",
              [ScreenName.DebugMockServer]: "mockserver/config",
            },
          },

          [NavigatorName.CustomImage]: {
            screens: {
              /**
               * ie: "ledgerlive://custom-image"
               */
              [ScreenName.CustomImageStep0Welcome]: "custom-image",
            },
          },
          [NavigatorName.LandingPages]: {
            screens: {
              /**
               * @params ?useCase: LandingPageUseCase
               * ie: "ledgerlive://landing-page?useCase=LP_Generic" will open the landing page screen with the use case LP_Generic
               *
               */
              [ScreenName.GenericLandingPage]: "landing-page",
              [ScreenName.LargeMoverLandingPage]: "landing-page-large-mover",
            },
          },

          [ScreenName.LedgerSyncDeepLinkHandler]: "ledgersync",
        },
      },
    },
  },
});

export const getOnboardingLinkingOptions = ({
  acceptedTermsOfUse,
  isDeviceOnboardingEnabled = false,
}: OnboardingLinkingOptionsParams) => ({
  ...linkingOptions(),
  config: {
    initialRouteName: NavigatorName.BaseOnboarding,
    screens: !acceptedTermsOfUse
      ? {}
      : {
          ...(isDeviceOnboardingEnabled
            ? deviceOnboardingSyncScreenConfig
            : {
                [NavigatorName.BaseOnboarding]: {
                  screens: {
                    [NavigatorName.Onboarding]: {
                      initialRouteName: ScreenName.OnboardingWelcome,
                      screens: {
                        [ScreenName.OnboardingBleDevicePairingFlow]: SYNC_ONBOARDING_DEEP_LINK_PATH,
                      },
                    },
                  },
                },
              }),
          [NavigatorName.Base]: {
            screens: {
              [ScreenName.PostBuyDeviceScreen]: "hw-purchase-success",
              /**
               * @params ?platform: string
               * ie: "ledgerlive://discover/protect?theme=light" will open the catalog and the protect dapp with a light theme as parameter
               */
              [ScreenName.PlatformApp]: "discover/:platform",
              [ScreenName.Recover]: "recover/:platform",
              [ScreenName.RedirectToOnboardingRecoverFlow]: "recover-restore-flow",
              [NavigatorName.Settings]: {
                screens: {
                  [ScreenName.DebugMockServer]: "mockserver/config",
                },
              },
            },
          },
        },
  },
});

const emptyObject: LiveAppManifest[] = [];

function isScreenInState(
  screenName: string,
  state?: NavigationState | PartialState<NavigationState>,
) {
  if (!state) {
    return false;
  }
  for (let i = 0; i < state.routes.length; i++) {
    if (state.routes[i].name === screenName) {
      return true;
    }
    if (state.routes[i].state && isScreenInState(screenName, state.routes[i].state)) {
      return true;
    }
  }
  return false;
}

export const DeeplinksProvider = ({
  children,
  resolvedTheme,
}: {
  children: React.ReactNode;
  resolvedTheme: "light" | "dark";
}) => {
  logStartupEvent("DeeplinksProvider render");

  const dispatch = useDispatch();
  const store = useStore();
  const triggeredAppStartRef = useRef(true);
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);

  // Hook to close drawers when deeplink is triggered after app was in background
  const onDeeplinkReceived = useDeeplinkDrawerCleanup();

  const { state } = useRemoteLiveAppContext();
  const liveAppProviderInitialized = !!state.value || !!state.error;
  const manifests = state?.value?.liveAppByIndex || emptyObject;
  const { state: localManifests } = useLocalLiveAppContext();
  // Can be either true, false or null, meaning we don't know yet
  const userAcceptedTerms = useGeneralTermsAccepted();
  const buySellUiFlag = useFeature("buySellUi");
  const genericAwarenessModalFlag = useFeature("lwmGenericAwarenessModal");

  const web3hubFlag = useFeature("web3hub");
  const lwmProductTourFlag = useFeature("lwmProductTour");
  const lwmBackupHubFlag = useFeature("lwmBackupHub");
  const lwmPayTabFlag = useFeature("lwmPayTab");
  const lwmContactsFlag = useFeature("lwmContacts");
  const agentIntentFlag = useFeature("agentIntent");
  const predictionsFlag = useFeature("ptxPredictionsLiveAppMobile");
  const deviceOnboardingFlag = useFeature("deviceOnboarding");

  const buySellUiManifestId = buySellUiFlag?.params?.manifestId;
  const predictionsManifestId = predictionsFlag?.params?.manifest_id;
  // Only the master toggle here: seeded or unseeded is decided later, once the device is read.
  const isDeviceOnboardingEnabled = Boolean(deviceOnboardingFlag?.enabled);

  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const theme = themes[resolvedTheme] as ReactNavigation.Theme;

  const linking = useMemo<LinkingOptions<ReactNavigation.RootParamList>>(() => {
    const options = linkingOptions({ isDeviceOnboardingEnabled });
    return (
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      {
        ...(hasCompletedOnboarding
          ? {
              ...options,
              config: {
                ...options.config,
                screens: {
                  ...options.config.screens,
                  [NavigatorName.Base]: {
                    ...options.config.screens[NavigatorName.Base],
                    screens: {
                      ...options.config.screens[NavigatorName.Base].screens,

                      /**
                       * @params ?platform: string
                       * ie: "ledgerlive://discover/paraswap?theme=light" will open the catalog and the paraswap dapp with a light theme as parameter
                       */
                      ...(!web3hubFlag?.enabled
                        ? {
                            [ScreenName.PlatformApp]: "discover/:platform",
                          }
                        : {
                            [NavigatorName.Web3Hub]: {
                              screens: {
                                [ScreenName.Web3HubApp]: "discover/:manifestId",
                              },
                            },
                          }),

                      /** "ledgerlive://assets will open assets screen. */
                      [NavigatorName.Assets]: {
                        screens: {
                          /**
                           * @params ?showHeader: boolean
                           * @params ?isSyncEnabled: boolean
                           * @params ?sourceScreenName: string
                           * ie: "ledgerlive://assets?showHeader=true will open assets screen with header
                           * ie "ledgerlive://assets?isSyncEnabled=true will open assets screen with sync enabled
                           * ie "ledgerlive://assets?sourceScreenName=Portfolio will open assets screen with source screen name Portfolio for tracking inside the screen
                           */
                          [ScreenName.AssetsList]: "assets",
                        },
                      },
                      /**
                       * ie: "ledgerlive://perps" -> will redirect to the perps page
                       */
                      [NavigatorName.Perps]: {
                        screens: {
                          [ScreenName.PerpsTab]: "perps",
                        },
                      },
                      ...(lwmContactsFlag?.enabled && {
                        /**
                         * ie: "ledgerlive://contacts" opens the Contacts screen
                         */
                        [NavigatorName.MyWallet]: {
                          initialRouteName: ScreenName.MyWallet,
                          screens: {
                            [ScreenName.MyWalletContacts]: CONTACTS_DEEP_LINK_PATH,
                          },
                        },
                      }),
                      /**
                       * ie: "ledgerlive://borrow" will open the borrow screen
                       * ie: "ledgerlive://borrow?intent=deposit&collateralCurrencyId=XXXX" will open the borrow deposit flow
                       */
                      [NavigatorName.Borrow]: {
                        screens: {
                          [ScreenName.Borrow]: "borrow",
                        },
                      },
                      /**
                       * ie: "ledgerlive://predictions?eventSlug=XXXX" will open the predictions screen on that event
                       */
                      [NavigatorName.Predictions]: {
                        screens: {
                          [ScreenName.Predictions]: "predictions",
                        },
                      },
                      /**
                       * ie: "ledgerlive://swap/history?swapId=XXXX" -> will open the swap history with that swap's status drawer
                       */
                      [NavigatorName.SwapSubScreens]: {
                        screens: {
                          [ScreenName.SwapHistory]: "swap/history",
                        },
                      },
                      [NavigatorName.Main]: {
                        initialRouteName: ScreenName.Portfolio,
                        screens: {
                          /**
                           * ie: "ledgerlive://portfolio" -> will redirect to the portfolio
                           */

                          [NavigatorName.Portfolio]: {
                            screens: {
                              [ScreenName.Portfolio]: "portfolio",
                            },
                          },

                          /**
                           * ie: "ledgerlive://swap" -> will redirect to the main swap page
                           * @params ?affiliate: string, ?fromToken: string, ?toToken: string, ?amountFrom: string, ?amountTo: string, ?fromCurrency: string, ?toCurrency: string
                           * ie: "ledgerlive://swap?refererId=lol&fromToken=bitcoin&toToken=ethereum&amountFrom=100&affiliate=partner123"
                           */
                          [NavigatorName.Swap]: {
                            screens: {
                              [ScreenName.SwapTab]: "swap",
                            },
                          },
                          [NavigatorName.Earn]: {
                            screens: {
                              /**
                               * ie: "ledgerlive://earn" will open earn dashboard page
                               *
                               * @params ?action: string
                               * ie: "ledgerlive://earn?action=stake" will open staking flow
                               *
                               * * @params ?action: string
                               * * @params &accountId: string
                               * ie: "ledgerlive://earn?action=stake-account&accountId=XXXX" will open staking flow with specific account
                               *
                               * * @params ?action: string
                               * * @params ?currencyId: string
                               * ie: "ledgerlive://earn?action=get-funds&currencyId=ethereum" will open buy drawer with currency
                               *
                               * ie: "ledgerlive://earn/simulate" will open the earn rewards simulator
                               *
                               */
                              [ScreenName.Earn]: "earn",
                            },
                          },
                          ...(!web3hubFlag?.enabled
                            ? {
                                [NavigatorName.Discover]: {
                                  screens: {
                                    /**
                                     * ie: "ledgerlive://discover" will open the catalog
                                     */
                                    [ScreenName.PlatformCatalog]: "discover",
                                  },
                                },
                              }
                            : {
                                [NavigatorName.Web3HubTab]: {
                                  screens: {
                                    [ScreenName.Web3HubMain]: "discover",
                                  },
                                },
                              }),
                          ...(lwmPayTabFlag?.enabled && {
                            /**
                             * ie: "ledgerlive://paytab" will open the Pay tab
                             */
                            [NavigatorName.PayTab]: {
                              screens: {
                                [ScreenName.PayTab]: PAY_TAB_DEEP_LINK_PATH,
                              },
                            },
                          }),
                          [NavigatorName.MyLedger]: {
                            screens: {
                              /**
                               * ie: "ledgerlive://myledger" will open MyLedger page
                               *
                               * @params ?installApp: string
                               * ie: "ledgerlive://myledger?installApp=bitcoin" will open myledger with "bitcoin" prefilled in the search input
                               *
                               * * @params ?searchQuery: string
                               * ie: "ledgerlive://myledger?searchQuery=bitcoin" will open myledger with "bitcoin" prefilled in the search input
                               */
                              [ScreenName.MyLedgerChooseDevice]: "myledger",
                            },
                          },
                        },
                      },
                      [NavigatorName.Accounts]: {
                        screens: {
                          /**
                           * @params currencyId: string (path parameter)
                           * ie: "ledgerlive://asset/bitcoin" will open the Bitcoin Asset screen.
                           */
                          [ScreenName.Asset]: "asset/:currencyId",
                          /**
                           * @params ?sourceScreenName: string
                           * ie: "ledgerlive://crypto-addresses" or "ledgerlive://accounts" will open the crypto addresses screen.
                           */
                          [ScreenName.CryptoAddresses]: {
                            path: "crypto-addresses",
                            alias: ["accounts"],
                          },
                        },
                      },
                    },
                  },
                },
              },
            }
          : getOnboardingLinkingOptions({
              acceptedTermsOfUse: !!userAcceptedTerms,
              isDeviceOnboardingEnabled,
            })),
        subscribe(listener) {
          const sub = Linking.addEventListener("url", ({ url }) => {
            // Track deeplink session when app comes from background
            track("Start", { isDeeplinkSession: true });
            triggeredAppStartRef.current = false;

            // Close all drawers if app was in background before deeplink
            onDeeplinkReceived();

            // Prevent default deep link if we're already in a wallet connect route.
            const navigationState = navigationRef.current?.getState();
            if (
              isWalletConnectLink(url) &&
              isScreenInState(ScreenName.WalletConnectConnect, navigationState)
            ) {
              const uri = isWalletConnectUrl(url) ? url : new URL(url).searchParams.get("uri");
              // Only update for a connection not a request
              if (uri && uri !== "wc:" && !new URL(uri).searchParams.get("requestId")) {
                // TODO use wallet-api to push event instead of reloading the webview
                dispatch(setWallectConnectUri(uri));
              }
              return;
            }

            listener(getProxyURL(url, buySellUiManifestId));
          });
          // Clean up the event listeners
          return () => {
            sub.remove();
          };
        },
        getActionFromState: getActionFromAssetDetailDeeplinkState,
        getStateFromPath: (path, config) => {
          const url = parseDeeplinkPath(path);
          const { hostname, searchParams, pathname } = url;
          const query = Object.fromEntries(searchParams);
          const {
            ajs_prop_campaign: ajsPropCampaign,
            ajs_prop_track_data: ajsPropTrackData,
            ajs_prop_source: ajsPropSource,
            currency,
            installApp,
            appName,
            deeplinkSource,
            deeplinkType,
            deeplinkDestination,
            deeplinkChannel,
            deeplinkMedium,
            deeplinkCampaign,
            deeplinkLocation,
          } = query;

          if (!ajsPropSource && !Config.MOCK) {
            /** Internal deep links cause the app to "background" on Android.
             * If "password lock" is enabled then this opens a re-authentication modal every time the user navigates by deep link.
             * If there is no ajsPropSource then assume deep link is from an internal app, so temporarily prevent password lock:
             */
            dispatch(blockPasswordLock(true)); // TODO: Remove this and the timeout after AuthPass refactor
            setTimeout(() => {
              dispatch(blockPasswordLock(false));
            }, 4000); // Allow 4 seconds before resetting password lock, unless on Detox e2e test, as this breaks CI.
          }

          const triggeredAppStart = triggeredAppStartRef.current;
          triggeredAppStartRef.current = false;

          // Track deeplink only when ajsPropSource attribute exists.
          if (ajsPropSource) {
            track(TRACKING_EVENT, {
              triggeredAppStart,
              deeplinkSource: ajsPropSource,
              deeplinkCampaign: ajsPropCampaign,
              url: hostname,
              currency,
              installApp,
              appName,
              deeplinkLocation,
              ...(ajsPropTrackData ? JSON.parse(ajsPropTrackData) : {}),
            });
          } else
            track(TRACKING_EVENT, {
              triggeredAppStart,
              deeplinkSource,
              deeplinkType,
              deeplinkDestination,
              deeplinkChannel,
              deeplinkMedium,
              deeplinkCampaign,
              deeplinkLocation,
            });

          const platform = pathname.split("/")[1];

          if (hostname === "landing-page-large-mover") {
            const validatedLedgerIds = validateLargeMoverLedgerIds(searchParams.get("ledgerIds"));
            if (validatedLedgerIds) {
              url.searchParams.delete("currencyIds");
              url.searchParams.set("ledgerIds", validatedLedgerIds);
            } else {
              return handleMarketBannerDeeplink();
            }
            return getStateFromPath(url.href?.split("://")[1], config);
          }

          if (hostname === "account") {
            const accountState = handleAccountDeeplink({
              currency: searchParams.get("currency"),
              address: searchParams.get("address"),
              accounts: accountsSelector(store.getState()),
              hasCompletedOnboarding,
              isReadOnly: readOnlyModeEnabledSelector(store.getState()),
            });
            if (accountState) return accountState;
          }

          // Handle market & asset deeplinks - resolve the target before navigation.
          if (hostname === "market" || hostname === "asset") {
            const intent = resolveMarketOrAssetDeeplinkIntent({
              hostname,
              pathname,
              categoryParam: searchParams.get("category"),
            });

            switch (intent.type) {
              case "asset-detail":
                return handleAssetDetailDeeplink({
                  currencyId: intent.currencyId,
                  source: intent.source,
                  marketState: intent.marketState,
                });
              case "market-banner":
                return handleMarketBannerDeeplink(intent.category);
              case "portfolio":
                return getStateFromPath("portfolio", config);
            }
          }

          // Handle modular drawer deeplinks (receive & add-account)
          if (hostname === "receive" || hostname === "add-account") {
            return handleModularDrawerDeeplink(
              hostname,
              searchParams,
              dispatch,
              config,
              store.getState,
            );
          }

          if (hostname === "paytab" && !lwmPayTabFlag?.enabled) {
            return getStateFromPath("card", config);
          }

          if (hostname === CONTACTS_DEEP_LINK_PATH && !lwmContactsFlag?.enabled) {
            return getStateFromPath("portfolio", config);
          }

          if (hostname === "earn") {
            const earnParamAction = searchParams.get("action");
            const validatedAction = validateEarnAction(earnParamAction);

            if (!validatedAction && earnParamAction) {
              logSecurityEvent("blocked_action", {
                hostname,
                action: earnParamAction,
                reason: "Invalid action type",
              });
              return;
            }

            switch (validatedAction) {
              case EarnDeeplinkAction.INFO_MODAL: {
                const validatedModal = validateEarnInfoModal(
                  searchParams.get("message"),
                  searchParams.get("messageTitle"),
                  searchParams.get("learnMoreLink"),
                );

                if (!validatedModal) {
                  logSecurityEvent("validation_failed", {
                    hostname,
                    action: validatedAction,
                    reason: "Invalid info modal parameters",
                  });
                  return;
                }

                dispatch(makeSetEarnInfoModalAction(validatedModal));
                return;
              }
              case EarnDeeplinkAction.MENU_MODAL: {
                const validatedModal = validateEarnMenuModal(
                  searchParams.get("title"),
                  searchParams.get("options"),
                );

                if (!validatedModal) {
                  logSecurityEvent("validation_failed", {
                    hostname,
                    action: validatedAction,
                    reason: "Invalid menu modal parameters",
                  });
                  return;
                }

                dispatch(
                  makeSetEarnMenuModalAction({
                    title: validatedModal.title,
                    options: validatedModal.options,
                  }),
                );
                return;
              }
              case EarnDeeplinkAction.PROTOCOL_INFO_MODAL: {
                dispatch(makeSetEarnProtocolInfoModalAction(true));
                return;
              }
            }
            if (pathname === "/deposit") {
              const validatedModal = validateEarnDepositScreen(
                searchParams.get("cryptoAssetId") || undefined,
                searchParams.get("accountId") || undefined,
                searchParams.get("protocolId") || undefined,
              );
              url.pathname = "";
              url.searchParams.set("action", "deposit");
              url.searchParams.set("cryptoAssetId", validatedModal.cryptoAssetId ?? "");
              url.searchParams.set("accountId", validatedModal.accountId ?? "");
              url.searchParams.delete("protocolId");
              if (validatedModal.protocolId) {
                url.searchParams.set("protocolId", validatedModal.protocolId);
              }
              return getStateFromPath(url.href?.split("://")[1], config);
            }
            if (pathname === "/simulate") {
              url.pathname = "";
              url.searchParams.set("action", "simulate");
              return getStateFromPath(url.href?.split("://")[1], config);
            }
          }
          if (hostname === "swap") {
            if (pathname === "/history") {
              const swapId = searchParams.get("swapId");
              const historyPath = swapId
                ? `swap/history?swapId=${encodeURIComponent(swapId)}`
                : "swap/history";
              return getStateFromPath(historyPath, config);
            }
            const swapParams = new URLSearchParams();
            const fromPath = searchParams.get("fromPath");
            const fromToken = searchParams.get("fromToken");
            const toToken = searchParams.get("toToken");
            const amountFrom = searchParams.get("amountFrom");
            const affiliate = searchParams.get("affiliate");
            const fromCurrency = searchParams.get("fromCurrency");
            const toCurrency = searchParams.get("toCurrency");
            const toAccountId = searchParams.get("toAccountId");
            const fromAccountId = searchParams.get("fromAccountId");
            if (fromPath) swapParams.set("fromPath", fromPath);
            if (fromToken) swapParams.set("fromTokenId", fromToken);
            if (toToken) swapParams.set("toTokenId", toToken);
            if (fromCurrency) swapParams.set("fromCurrencyId", fromCurrency);
            if (toCurrency) swapParams.set("toCurrencyId", toCurrency);
            if (amountFrom) swapParams.set("amountFrom", amountFrom);
            if (affiliate) swapParams.set("affiliate", affiliate);
            if (toAccountId) swapParams.set("toAccountId", toAccountId);
            if (fromAccountId) swapParams.set("fromAccountId", fromAccountId);
            const swapSearch = swapParams.toString();
            const pathWithParams = swapSearch ? `swap?${swapSearch}` : "swap";
            return getStateFromPath(pathWithParams, config);
          }

          if (hostname === AGENT_INTENT_DEEP_LINK_PATH) {
            return handleAgentIntentDeeplink({
              isAgentIntentEnabled: agentIntentFlag?.enabled ?? false,
              canOpenIntents: selectCanUseAgentIntentApi(store.getState()),
              pathname,
              search: url.search,
              config,
            });
          }

          if (hostname === "borrow") {
            return getStateFromPath(getBorrowDeeplinkPath(query), config);
          }

          if (hostname === "product-tour") {
            const productTourState = handleProductTourDeeplink({
              isLwmProductTourEnabled: lwmProductTourFlag?.enabled ?? false,
              hasCompletedOnboarding,
              dispatch,
              config,
            });
            if (productTourState) return productTourState;
          }

          if (hostname === "backup-hub") {
            const backupHubState = handleBackupHubDeeplink({
              isLwmBackupHubEnabled: lwmBackupHubFlag?.enabled ?? false,
              hasCompletedOnboarding,
              dispatch,
              config,
            });
            if (backupHubState) return backupHubState;
          }

          if (hostname === "generic-awareness-modal") {
            return handleGenericAwarenessModalDeeplink({
              isGenericAwarenessModalEnabled: genericAwarenessModalFlag?.enabled ?? false,
              hasCompletedOnboarding,
              searchParams,
              dispatch,
              config,
            });
          }

          // Handle wallet deeplink with installApp param
          // ledgerlive://wallet?installApp=RecoveryKeyUpdater
          if (
            (hostname === "wallet" || hostname === "portfolio") &&
            installApp &&
            isValidInstallApp(installApp)
          ) {
            dispatch(openDeeplinkInstallAppDrawer({ appToInstall: installApp }));
            return getStateFromPath("portfolio", config);
          }

          if (
            hostname === "predictions" ||
            ((hostname === "discover" || hostname === "recover") && platform)
          ) {
            return handleLiveAppDeeplink({
              url,
              hasCompletedOnboarding,
              isLiveAppProviderInitialized: liveAppProviderInitialized,
              localManifests,
              remoteManifests: manifests,
              isPredictionsEnabled: !!predictionsFlag?.enabled,
              predictionsManifestId,
              config,
            });
          }

          const w40State = handleWallet40Deeplink(hostname, platform, query);
          if (w40State) return w40State;

          return getStateFromPath(path, config);
        },
      } as LinkingOptions<ReactNavigation.RootParamList>
    );
  }, [
    hasCompletedOnboarding,
    userAcceptedTerms,
    onDeeplinkReceived,
    buySellUiManifestId,
    dispatch,
    store,
    liveAppProviderInitialized,
    manifests,
    localManifests,
    predictionsManifestId,
    predictionsFlag?.enabled,
    web3hubFlag?.enabled,
    genericAwarenessModalFlag?.enabled,
    lwmProductTourFlag?.enabled,
    lwmBackupHubFlag?.enabled,
    lwmPayTabFlag?.enabled,
    lwmContactsFlag?.enabled,
    agentIntentFlag?.enabled,
    isDeviceOnboardingEnabled,
  ]);
  const [isReady, setIsReady] = React.useState(false);
  const [isNavigationContainerReady, setIsNavigationContainerReady] = React.useState(false);

  useEffect(() => {
    if (userAcceptedTerms === null) return;
    setIsReady(true);
  }, [userAcceptedTerms]);

  useEffect(
    () => () => {
      if (isReadyRef.current) {
        isReadyRef.current = false;
      }
    },
    [],
  );

  return (
    <View style={styles.appBackground}>
      <SplashScreenHandle
        isNavigationReady={isReady && isNavigationContainerReady}
        onAppReady={handleStartComplete}
      >
        {isReady ? (
          <NavigationContainer
            theme={theme}
            linking={linking}
            ref={navigationRef}
            onReady={() => {
              setIsNavigationContainerReady(true);
              isReadyRef.current = true;
            }}
          >
            {children}
          </NavigationContainer>
        ) : null}
      </SplashScreenHandle>
    </View>
  );
};
