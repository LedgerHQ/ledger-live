import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { NavigatorName, ScreenName } from "~/const";
import GeneralSettings from "~/screens/Settings/General";
import { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { getSdk } from "@ledgerhq/ledger-key-ring-protocol/index";
import { WalletSyncNavigatorStackParamList } from "~/components/RootNavigator/types/WalletSyncNavigator";
import WalletSyncNavigator from "../WalletSyncNavigator";
import { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { screen, withFlagOverrides } from "@tests/test-renderer";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";
import { EMPTY } from "rxjs";
import { NotificationsPromptProvider } from "LLM/features/NotificationsPrompt";

const Stack = createNativeStackNavigator<
  BaseNavigatorStackParamList & SettingsNavigatorStackParamList & WalletSyncNavigatorStackParamList
>();

export function WalletSyncSettingsNavigator() {
  return (
    <NotificationsPromptProvider>
      <QueryClientProvider client={new QueryClient()}>
        <Stack.Navigator initialRouteName={ScreenName.GeneralSettings}>
          <Stack.Screen name={ScreenName.GeneralSettings} component={GeneralSettings} />
          <Stack.Screen
            name={NavigatorName.WalletSync}
            component={WalletSyncNavigator}
            options={{ headerShown: false }}
          />
        </Stack.Navigator>
      </QueryClientProvider>
    </NotificationsPromptProvider>
  );
}

export function WalletSyncSharedNavigator() {
  return (
    <NotificationsPromptProvider>
      <QueryClientProvider client={new QueryClient()}>
        <Stack.Navigator initialRouteName={NavigatorName.WalletSync}>
          <Stack.Screen
            name={NavigatorName.WalletSync}
            component={WalletSyncNavigator}
            options={{ headerShown: false }}
          />
        </Stack.Navigator>
      </QueryClientProvider>
    </NotificationsPromptProvider>
  );
}

export const LEGACY_DRAWER = "drawer-backdrop";

export const activationSheet = () =>
  screen
    .UNSAFE_getAllByType(QueuedBottomSheet)
    .find(sheet => sheet.props.testID === "wallet-sync-activation-sheet");

export const simpleTrustChain = {
  rootId: "rootId",
  deviceId: "deviceId",
  applicationPath: "applicationPath",
  trustchainId: "trustchainId",
  walletSyncEncryptionKey: "walletSyncEncryptionKey",
};

export const INITIAL_TEST = withFlagOverrides(
  {
    llmWalletSync: {
      enabled: true,
      params: {
        environment: "STAGING",
        watchConfig: {},
        learnMoreLink: "https://www.ledger.com",
      },
    },
  },
  state => ({
    ...state,
    settings: {
      ...state.settings,
      readOnlyModeEnabled: false,
    },
  }),
);

export const mockedSdk = getSdk(
  true,
  {
    applicationId: 12,
    name: "LLD Integration",
    apiBaseUrl: getWalletSyncEnvironmentParams("STAGING").trustchainApiBaseUrl,
  },
  () => () => EMPTY,
);
