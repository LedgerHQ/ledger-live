import React from "react";
import { MemoryRouter, useLocation } from "react-router";
import { render, screen } from "tests/testSetup";
import DevToolsScreen from "../screens/DevToolsScreen";
import { DESKTOP_DEBUG_SCREEN_ROUTES } from "../../Settings/sections/debugScreenRoutes";

function CurrentSearch() {
  return <span data-testid="current-search">{useLocation().search}</span>;
}

function CurrentState() {
  return <span data-testid="current-state">{JSON.stringify(useLocation().state)}</span>;
}

const mockNavigate = jest.fn();
jest.mock("~/firebase-setup", () => ({
  getFirebaseConfig: () => ({ projectId: "ledger-live-staging" }),
}));
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));
jest.mock("@devtools/transport-panel", () => ({
  TransportPanel: () => null,
}));

const devToolsSpy = jest.fn();
const mockRecordedAction = jest.fn();
jest.mock("@devtools/shell", () => ({
  DevTools: (props: { config: unknown; onClose: () => void }) => {
    devToolsSpy(props);
    return (
      <button type="button" onClick={props.onClose}>
        close-devtools
      </button>
    );
  },
}));

jest.mock("@devtools/bindings", () => ({
  AccountRedactionProvider: ({ children }: { children: React.ReactNode }) => children,
  useFeatureFlagsToolProps: () => ({ marker: "ff-props" }),
  usePayCardToolProps: () => ({ marker: "pay-card-props" }),
  useEnvDevToolProps: () => ({ marker: "env-props" }),
  useProdToggle: () => ({
    useProd: false,
    setUseProd: jest.fn(),
    trustchainApiBaseUrl: "http://trustchain.test",
    cloudSyncApiBaseUrl: "http://cloud-sync.test",
  }),
  useTrustchainDevToolProps: () => ({ marker: "trustchain-props" }),
  useCloudSyncDevToolProps: () => ({ marker: "cloud-sync-props" }),
  useAccountDescriptorToolProps: () => ({ marker: "account-descriptor-props" }),
  useAccountBalanceToolProps: () => ({ marker: "account-balance-props" }),
  useAccountStakingToolProps: () => ({ marker: "account-staking-props" }),
  useAccountOperationToolProps: () => ({ marker: "account-operation-props" }),
  useAccountBalanceHistoryToolProps: () => ({ marker: "account-balance-history-props" }),
  useAccountPortfolioToolProps: () => ({ marker: "account-portfolio-props" }),
  useAccountDataToolProps: () => ({ marker: "account-data-props" }),
  useAccountSourcePortfolioToolProps: () => ({ marker: "account-source-portfolio-props" }),
  useAccountNameToolProps: () => ({ marker: "account-name-props" }),
  useAccountToolProps: () => ({ marker: "account-props" }),
  useAccountReceiveToolProps: () => ({ marker: "account-receive-props" }),
  useAccountExistenceToolProps: () => ({ marker: "account-existence-props" }),
  useAccountGateToolProps: () => ({ marker: "account-gate-props" }),
  useMockAccountsToolProps: () => ({ marker: "mock-accounts-props" }),
  useAccountDetailToolProps: () => ({ marker: "account-detail-props" }),
  useReceiveToolProps: () => ({ marker: "receive-props" }),
  useModularDrawerToolProps: () => ({ marker: "modular-drawer-props" }),
  useCryptoAssetsListToolProps: () => ({ marker: "crypto-assets-list-props" }),
  useWalletFeaturesToolProps: () => ({ marker: "wallet-features-props" }),
  useContactsToolProps: () => ({ marker: "contacts-props" }),
  usePredictionsToolProps: () => ({ marker: "predictions-props" }),
  createAccountDataRecorder: () => ({
    instrument: (sources: unknown) => sources,
    middleware: () => (next: (action: unknown) => unknown) => (action: unknown) => {
      mockRecordedAction(action);
      return next(action);
    },
  }),
  useAppConfigToolProps: () => ({ marker: "app-config-props" }),
  useCoinConfigToolProps: () => ({ marker: "coin-config-props" }),
}));

jest.mock("../AccountDiscovery/useAccountDiscoveryTool", () => ({
  useAccountDiscoveryTool: () => ({
    toolProps: { marker: "account-discovery-props" },
    run: null,
    onRunCancelled: jest.fn(),
    onRunFailed: jest.fn(),
  }),
}));

jest.mock("../DeviceOnboarding/useDeviceOnboardingTool", () => ({
  useDeviceOnboardingTool: () => ({ marker: "device-onboarding-props" }),
}));

jest.mock("../IntentWalletSync/useIntentWalletSyncTool", () => ({
  useIntentWalletSyncTool: () => ({
    toolProps: { marker: "intent-wallet-sync-props" },
    run: null,
    onRunCancelled: jest.fn(),
  }),
}));

jest.mock("../AppToggles/useAppTogglesTool", () => ({
  useAppTogglesTool: () => ({ marker: "app-toggles-props" }),
}));

jest.mock("../Toasts/useToastsTool", () => ({
  useToastsTool: () => ({ marker: "toasts-props" }),
}));

jest.mock("@devtools/wire", () => {
  const wireState = { hubUrl: "ws://127.0.0.1:9090", role: "host" };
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
});

describe("DevToolsScreen", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    devToolsSpy.mockClear();
  });

  it("mounts the DevTools shell with feature-flags and pay-card tool configs", () => {
    render(<DevToolsScreen />);

    expect(devToolsSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        config: [
          {
            id: "feature-flags",
            config: { marker: "ff-props", firebaseProject: "ledger-live-staging" },
          },
          { id: "env", config: { marker: "env-props" } },
          { id: "app-config", config: { marker: "app-config-props" } },
          { id: "coin-config", config: { marker: "coin-config-props" } },
          { id: "pay-card", config: { marker: "pay-card-props" } },
          { id: "trustchain", config: { marker: "trustchain-props" } },
          { id: "cloud-sync", config: { marker: "cloud-sync-props" } },
          { id: "device-onboarding", config: { marker: "device-onboarding-props" } },
          { id: "account", config: { marker: "account-props" } },
          { id: "account-data", config: { marker: "account-data-props" } },
          {
            id: "account-source-portfolio",
            config: { marker: "account-source-portfolio-props" },
          },
          { id: "account-descriptor", config: { marker: "account-descriptor-props" } },
          { id: "account-discovery", config: { marker: "account-discovery-props" } },
          { id: "account-balance", config: { marker: "account-balance-props" } },
          { id: "account-staking", config: { marker: "account-staking-props" } },
          { id: "account-operation", config: { marker: "account-operation-props" } },
          { id: "account-balance-history", config: { marker: "account-balance-history-props" } },
          { id: "account-name", config: { marker: "account-name-props" } },
          { id: "account-receive", config: { marker: "account-receive-props" } },
          { id: "account-existence", config: { marker: "account-existence-props" } },
          { id: "account-gate", config: { marker: "account-gate-props" } },
          { id: "account-portfolio", config: { marker: "account-portfolio-props" } },
          { id: "mock-accounts", config: { marker: "mock-accounts-props" } },
          { id: "account-detail", config: { marker: "account-detail-props" } },
          { id: "receive", config: { marker: "receive-props" } },
          { id: "modular-drawer", config: { marker: "modular-drawer-props" } },
          { id: "crypto-assets-list", config: { marker: "crypto-assets-list-props" } },
          { id: "wallet-features", config: { marker: "wallet-features-props" } },
          { id: "contacts", config: { marker: "contacts-props" } },
          { id: "predictions", config: { marker: "predictions-props" } },
          { id: "intent-wallet-sync", config: { marker: "intent-wallet-sync-props" } },
          { id: "app-toggles", config: { marker: "app-toggles-props" } },
          {
            id: "logs",
            config: {
              live: expect.objectContaining({ name: "this app" }),
              onExport: expect.any(Function),
              onOpenUrl: expect.any(Function),
            },
          },
          { id: "toasts", config: { marker: "toasts-props" } },
        ],
      }),
    );
  });

  it("plugs the account data recorder into the store when it opens", () => {
    const { store } = render(<DevToolsScreen />);

    store.dispatch({ type: "DEVTOOLS_TEST_ACTION" });

    expect(mockRecordedAction).toHaveBeenCalledWith({ type: "DEVTOOLS_TEST_ACTION" });
  });

  it.each(Object.values(DESKTOP_DEBUG_SCREEN_ROUTES).filter(route => route.includes("?tool=")))(
    "opens DevTools on the tool of the Debug shortcut %s",
    route => {
      render(<DevToolsScreen />, { initialRoute: route });

      const toolId = new URL(route, "app://ledger").searchParams.get("tool");
      expect(devToolsSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ initialToolId: toolId }),
      );
    },
  );

  it("removes the tool from the address once DevTools opens on it", async () => {
    render(
      <>
        <DevToolsScreen />
        <CurrentSearch />
      </>,
      { initialRoute: "/devtools?tool=env" },
    );

    expect(await screen.findByTestId("current-search")).toBeEmptyDOMElement();
    expect(devToolsSpy).toHaveBeenLastCalledWith(expect.objectContaining({ initialToolId: "env" }));
  });

  it("keeps the page it was opened from when it removes the tool from the address", async () => {
    const openedFrom = { openedFrom: "/settings/debug/configuration" };
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/settings/debug/devTools", search: "?tool=env", state: openedFrom },
        ]}
      >
        <DevToolsScreen onClose={jest.fn()} />
        <CurrentSearch />
        <CurrentState />
      </MemoryRouter>,
      { skipRouter: true },
    );

    expect(await screen.findByTestId("current-search")).toBeEmptyDOMElement();
    expect(screen.getByTestId("current-state")).toHaveTextContent(JSON.stringify(openedFrom));
  });

  it("opens DevTools on its overview when the address names an unknown tool", () => {
    render(<DevToolsScreen />, { initialRoute: "/devtools?tool=unknown-tool" });

    expect(devToolsSpy).toHaveBeenCalledWith(expect.objectContaining({ initialToolId: undefined }));
  });

  it("ignores the tool in the address and drops the header when DevTools opens in its own window", () => {
    render(<DevToolsScreen isInOwnWindow />, { initialRoute: "/devtools?tool=env" });

    expect(devToolsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ initialToolId: undefined, onClose: undefined, hidesHeader: true }),
    );
  });

  it("opens on the tool in the address when the Settings page gives its own close", () => {
    render(<DevToolsScreen onClose={jest.fn()} />, {
      initialRoute: "/settings/debug/devTools?tool=env",
    });

    expect(devToolsSpy).toHaveBeenLastCalledWith(expect.objectContaining({ initialToolId: "env" }));
  });

  it("navigates back when DevTools requests close", async () => {
    const { user } = render(<DevToolsScreen />);

    await user.click(screen.getByText("close-devtools"));

    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  it("uses the provided onClose instead of navigating back", async () => {
    const onClose = jest.fn();
    const { user } = render(<DevToolsScreen onClose={onClose} />);

    await user.click(screen.getByText("close-devtools"));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
