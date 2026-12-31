import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { render } from "@tests/test-renderer";
import { NotificationsPromptProvider } from "LLM/features/NotificationsPrompt";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { ScreenName } from "~/const";
import DevToolsScreen from "../screens/DevToolsScreen";
import { MOBILE_DEBUG_SCREEN_ROUTES } from "../../Settings/sections/debug/debugScreenRoutes";

const devToolsSpy = jest.fn();
jest.mock(
  "@devtools/shell",
  () => ({
    DevTools: (props: unknown) => {
      devToolsSpy(props);
      return null;
    },
  }),
  { virtual: true },
);
jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: "ledger-live-staging" } }),
}));
jest.mock(
  "@devtools/bindings",
  () => ({
    useFeatureFlagsToolProps: () => ({ marker: "ff-props" }),
    usePayCardToolProps: () => ({ marker: "pay-card-props" }),
    useEnvDevToolProps: () => ({ marker: "env-props" }),
    useAppConfigToolProps: () => ({ marker: "app-config-props" }),
    useCoinConfigToolProps: () => ({ marker: "coin-config-props" }),
    useAccountDetailToolProps: () => ({ marker: "account-detail-props" }),
    useReceiveToolProps: () => ({ marker: "receive-props" }),
    useModularDrawerToolProps: () => ({ marker: "modular-drawer-props" }),
    useCryptoAssetsListToolProps: () => ({ marker: "crypto-assets-list-props" }),
    useWalletFeaturesToolProps: () => ({ marker: "wallet-features-props" }),
    useContactsToolProps: () => ({ marker: "contacts-props" }),
    usePredictionsToolProps: () => ({ marker: "predictions-props" }),
    useDeviceOnboardingToolState: () => ({
      log: [],
      machineContext: null,
      nextStates: [],
      inspect: jest.fn(),
    }),
    useDeviceOnboardingToolProps: ({
      session,
      toolState,
      featureFlag,
    }: Record<string, Record<string, unknown>>) => ({ ...session, ...toolState, ...featureFlag }),
  }),
  { virtual: true },
);
jest.mock("../IntentWalletSync/useIntentWalletSyncTool", () => ({
  useIntentWalletSyncTool: () => ({
    toolProps: { marker: "intent-wallet-sync-props" },
    run: null,
    onRunCancelled: jest.fn(),
  }),
}));

jest.mock("@features/platform-currencies", () => ({
  ...jest.requireActual("@features/platform-currencies"),
  useCurrenciesByIds: () => new Map(),
}));
jest.mock("@devtools/transport-panel", () => ({ TransportPanel: () => null }), { virtual: true });
jest.mock(
  "@devtools/wire",
  () => {
    const wireState = { hubUrl: "ws://127.0.0.1:9090", role: "tool" };
    return {
      buildTransport: () => ({
        transport: {},
        subscribe: () => () => {},
        getState: () => wireState,
        setHubUrl: jest.fn(),
      }),
      buildCopyStoreProtocol: () => ({}),
      buildLogsHostProtocol: () => ({}),
      combineProtocols: (...args: unknown[]) => args[0],
    };
  },
  { virtual: true },
);

function withBottomInset(children: React.ReactNode) {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 375, height: 812 },
        insets: { top: 0, left: 0, right: 0, bottom: 34 },
      }}
    >
      {children}
    </SafeAreaProvider>
  );
}

type TestStackParamList = Pick<SettingsNavigatorStackParamList, ScreenName.DebugDevTools>;

const Stack = createNativeStackNavigator<TestStackParamList>();

function renderDevToolsScreen(params?: TestStackParamList[ScreenName.DebugDevTools]) {
  return render(
    withBottomInset(
      <NotificationsPromptProvider>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name={ScreenName.DebugDevTools}
            component={DevToolsScreen}
            initialParams={params}
          />
        </Stack.Navigator>
      </NotificationsPromptProvider>,
    ),
  );
}

describe("DevToolsScreen", () => {
  beforeEach(() => {
    devToolsSpy.mockClear();
  });

  it("mounts DevTools with the configured tools and stack screen options padded by the bottom inset", () => {
    renderDevToolsScreen();

    expect(devToolsSpy).toHaveBeenCalled();
    const props = devToolsSpy.mock.lastCall![0];

    expect(props.config).toEqual([
      {
        id: "feature-flags",
        config: { marker: "ff-props", firebaseProject: "ledger-live-staging" },
      },
      { id: "env", config: { marker: "env-props" } },
      { id: "app-config", config: { marker: "app-config-props" } },
      { id: "coin-config", config: { marker: "coin-config-props" } },
      {
        id: "pay-card",
        config: {
          marker: "pay-card-props",
          onNavigateToPortfolio: expect.any(Function),
          onNavigateToPayTab: expect.any(Function),
          onNavigateToPaySuccess: expect.any(Function),
          onNavigateToPaySuccessMe: expect.any(Function),
          onNavigateToSendSuccess: expect.any(Function),
        },
      },
      {
        id: "device-onboarding",
        config: expect.objectContaining({
          status: "idle",
          connect: expect.any(Function),
          send: expect.any(Function),
          reset: expect.any(Function),
        }),
      },
      { id: "account-detail", config: { marker: "account-detail-props" } },
      { id: "receive", config: { marker: "receive-props" } },
      { id: "modular-drawer", config: { marker: "modular-drawer-props" } },
      { id: "crypto-assets-list", config: { marker: "crypto-assets-list-props" } },
      { id: "wallet-features", config: { marker: "wallet-features-props" } },
      { id: "contacts", config: { marker: "contacts-props" } },
      { id: "predictions", config: { marker: "predictions-props" } },
      { id: "intent-wallet-sync", config: { marker: "intent-wallet-sync-props" } },
      {
        id: "app-toggles",
        config: {
          toggles: [expect.objectContaining({ id: "simulate-apollo-device", isOn: false })],
        },
      },
      {
        id: "logs",
        config: {
          live: expect.objectContaining({ name: "this app" }),
          onExport: expect.any(Function),
        },
      },
    ]);
    expect(props.screenOptions.contentStyle).toEqual([expect.anything(), { paddingBottom: 34 }]);
  });

  it.each(
    Object.values(MOBILE_DEBUG_SCREEN_ROUTES).flatMap(route =>
      typeof route === "object" && route.name === ScreenName.DebugDevTools
        ? [route.params.toolId]
        : [],
    ),
  )("opens DevTools on the configured %s tool of its Debug shortcut", toolId => {
    renderDevToolsScreen({ toolId });

    const props = devToolsSpy.mock.lastCall![0];
    expect(props.config.map(({ id }: { id: string }) => id)).toContain(toolId);
    expect(props.initialToolId).toBe(toolId);
  });
});
