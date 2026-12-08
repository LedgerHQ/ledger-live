import React from "react";
import { act, render } from "@testing-library/react";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import type { UiHook } from "@ledgerhq/live-common/wallet-api/handlers/types";
import { app } from "~/renderer/bridge";
import { WalletAPIWebview } from "./WalletAPIWebview";
import { useWebviewState } from "./helpers";
import type { WebviewBridgeMessage } from "~/bridge/contract";

let mockUiHook: Partial<UiHook> = {};
const mockDispatch = jest.fn();
const mockOnDappMessage = jest.fn();
const mockOnLoad = jest.fn();
let mockNoAccounts = false;
const mockSession = { send: jest.fn(), receive: jest.fn(), deliver: jest.fn() };
const mockAccept = jest.fn();
let mockOnBridgeMessage: ((message: WebviewBridgeMessage) => void) | undefined;

jest.mock("@ledgerhq/live-common/wallet-api/react/useConfig", () => ({
  useConfig: jest.fn(() => ({})),
}));

jest.mock("@ledgerhq/live-common/wallet-api/react/useWalletAPIServer", () => ({
  useWalletAPIServer: jest.fn(({ uiHook }: { uiHook: Partial<UiHook> }) => {
    mockUiHook = uiHook;
    return {
      widgetLoaded: true,
      onLoad: mockOnLoad,
      onReload: jest.fn(),
      server: undefined,
    };
  }),
}));

jest.mock("@ledgerhq/live-common/wallet-api/react/useDappLogic", () => ({
  useDappLogic: () => ({
    onDappMessage: mockOnDappMessage,
    noAccounts: mockNoAccounts,
    isLoadingAccounts: false,
  }),
}));

jest.mock("./bridge", () => ({
  useWebviewBridgeSession: () => ({
    session: mockSession,
    accept: mockAccept,
    onMainFrameNavigation: jest.fn(),
  }),
  useWebviewBridgeMessages: (_ref: unknown, onBridgeMessage: (m: WebviewBridgeMessage) => void) => {
    mockOnBridgeMessage = onBridgeMessage;
  },
}));

jest.mock("./DappAccountGate", () => ({
  DappAccountGate: () => null,
}));

jest.mock("@ledgerhq/live-common/wallet-api/ModularDrawer/useDrawerConfiguration", () => ({
  useDrawerConfiguration: () => ({ createDrawerConfiguration: jest.fn() }),
}));

jest.mock("@ledgerhq/live-common/notifications/ToastProvider/index", () => ({
  useToasts: () => ({ pushToast: jest.fn() }),
}));

jest.mock("./helpers", () => ({
  useWebviewState: jest.fn(),
  getAttachedWebview: jest.fn(),
}));

jest.mock("LLD/hooks/redux", () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: () => unknown) => selector(),
}));

jest.mock("@domain/entity-client-identity", () => ({
  userIdSelector: () => ({ exportUserIdForWalletAPI: () => "user-id" }),
}));

jest.mock("~/renderer/reducers/accounts", () => ({
  ...jest.requireActual("~/renderer/reducers/accounts"),
  flattenAccountsSelector: () => [],
}));

jest.mock("~/renderer/reducers/settings", () => ({
  ...jest.requireActual("~/renderer/reducers/settings"),
  mevProtectionSelector: () => false,
  shareAnalyticsSelector: () => false,
}));

jest.mock("~/renderer/reducers/wallet", () => ({
  ...jest.requireActual("~/renderer/reducers/wallet"),
  walletSelector: () => ({ accountNames: new Map() }),
}));

jest.mock("@features/platform-feature-flags", () => ({
  useFeature: () => null,
}));

jest.mock("LLD/features/ModularDialog/hooks/useOpenAssetAndAccount", () => ({
  useOpenAssetAndAccount: () => ({ openAssetAndAccount: jest.fn() }),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const manifest: LiveAppManifest = {
  id: "test-app",
  name: "Test App",
  private: false,
  url: "https://example.com",
  homepageUrl: "https://example.com",
  icon: "",
  platforms: ["desktop"],
  apiVersion: "^2.0.0",
  manifestVersion: "2",
  branch: "stable",
  categories: [],
  currencies: "*",
  content: { shortDescription: { en: "Test" }, description: { en: "Test" } },
  permissions: [],
  domains: ["https://example.com"],
  visibility: "complete",
};

type Handler = (...args: unknown[]) => void;
const callbacks = { onSuccess: jest.fn(), onError: jest.fn(), onCancel: jest.fn() };

describe("WalletAPIWebview UI hooks", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "api", {
      value: { appDirname: "/fake/path" },
      writable: true,
    });
  });

  beforeEach(() => {
    jest.mocked(useWebviewState).mockReturnValue({
      webviewState: { loading: false, isAppUnavailable: false },
      webviewRef: { current: null },
      setWebviewRef: jest.fn(),
      webviewProps: {},
      webviewPartition: {},
      handleRefresh: jest.fn(),
    } as never);
    render(<WalletAPIWebview manifest={manifest} />);
  });

  it.each([
    "account.request",
    "account.receive",
    "account.publicKeyUnavailable",
    "message.sign",
    "transaction.sign",
    "transaction.signRaw",
    "device.transport",
    "device.select",
    "exchange.start",
    "exchange.complete",
  ] as const)("%s should bring the window to the front", name => {
    const handler = mockUiHook[name] as Handler;

    handler({ ...callbacks, transaction: {}, exchangeParams: {}, signFlowInfos: {} });

    expect(app.show).toHaveBeenCalledTimes(1);
  });

  it.each(["storage.get", "storage.set"] as const)(
    "%s should not bring the window to the front",
    name => {
      const handler = mockUiHook[name] as Handler;

      handler({ key: "key", value: "value", storeId: "store" });

      expect(app.show).not.toHaveBeenCalled();
    },
  );

  it.each(["device.transport", "device.select"] as const)(
    "%s should forward allowManager to MODAL_CONNECT_DEVICE",
    name => {
      mockDispatch.mockClear();
      const onSuccess = jest.fn();
      const onCancel = jest.fn();
      const handler = mockUiHook[name] as Handler;

      handler({ appName: "Ethereum", allowManager: true, onSuccess, onCancel });

      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "MODAL_OPEN",
          payload: expect.objectContaining({
            name: "MODAL_CONNECT_DEVICE",
            data: expect.objectContaining({
              appName: "Ethereum",
              allowManager: true,
              allowNonOnboardedDevice: true,
              onResult: onSuccess,
              onCancel,
            }),
          }),
        }),
      );
    },
  );
});

describe("WalletAPIWebview bridge messages", () => {
  const sendBridgeMessage = (message: Partial<WebviewBridgeMessage>) =>
    mockOnBridgeMessage?.({
      guestId: 1,
      origin: "https://example.com",
      channel: "webviewToParent",
      message: "{}",
      ...message,
    });

  beforeEach(() => {
    jest.clearAllMocks();
    mockAccept.mockReturnValue(mockSession);
    mockSession.deliver.mockImplementation((handle: () => void) => handle());
    jest.mocked(useWebviewState).mockReturnValue({
      webviewState: { loading: false, isAppUnavailable: false, url: "https://example.com" },
      webviewRef: { current: null },
      setWebviewRef: jest.fn(),
      webviewProps: {},
      webviewPartition: {},
      handleRefresh: jest.fn(),
    } as never);
    render(<WalletAPIWebview manifest={manifest} />);
  });

  it("hands Wallet API messages to the session of their origin", () => {
    sendBridgeMessage({ message: '{"id":1}' });

    expect(mockAccept).toHaveBeenCalledWith("https://example.com");
    expect(mockSession.receive).toHaveBeenCalledWith('{"id":1}');
    expect(mockOnDappMessage).not.toHaveBeenCalled();
  });

  it("hands dapp messages to the dapp logic through the session", () => {
    const request = { jsonrpc: "2.0", id: 1, method: "eth_chainId" };

    sendBridgeMessage({ channel: "dappToParent", message: request });

    expect(mockSession.deliver).toHaveBeenCalled();
    expect(mockOnDappMessage).toHaveBeenCalledWith(request);
    expect(mockSession.receive).not.toHaveBeenCalled();
  });

  it("drops messages that the session does not accept", () => {
    mockAccept.mockReturnValue(undefined);

    sendBridgeMessage({ origin: "https://other.example.com" });
    sendBridgeMessage({ channel: "dappToParent", message: { jsonrpc: "2.0" } });

    expect(mockSession.receive).not.toHaveBeenCalled();
    expect(mockOnDappMessage).not.toHaveBeenCalled();
  });

  it("drops malformed payloads", () => {
    sendBridgeMessage({ message: { not: "a string" } });
    sendBridgeMessage({ channel: "dappToParent", message: "not an object" });

    expect(mockSession.receive).not.toHaveBeenCalled();
    expect(mockOnDappMessage).not.toHaveBeenCalled();
  });
});

describe("WalletAPIWebview load", () => {
  it("listens to the webview load once the dapp account gate opens", () => {
    const webviewRef: { current: HTMLElement | null } = { current: null };
    jest.mocked(useWebviewState).mockReturnValue({
      webviewState: { loading: false, isAppUnavailable: false },
      webviewRef,
      setWebviewRef: (node: HTMLElement | null) => {
        webviewRef.current = node;
      },
      webviewProps: {},
      webviewPartition: {},
      handleRefresh: jest.fn(),
    } as never);
    const dappManifest = { ...manifest, dapp: { networks: [], provider: "evm" } } as never;
    mockNoAccounts = true;
    const { rerender } = render(
      <WalletAPIWebview manifest={dappManifest} setCurrentAccountHistDb={jest.fn()} />,
    );
    expect(webviewRef.current).toBeNull();

    mockNoAccounts = false;
    rerender(<WalletAPIWebview manifest={dappManifest} setCurrentAccountHistDb={jest.fn()} />);
    act(() => {
      webviewRef.current?.dispatchEvent(new Event("did-finish-load"));
    });

    expect(mockOnLoad).toHaveBeenCalledTimes(1);
  });
});

describe("WalletAPIWebview preloader selection", () => {
  beforeEach(() => {
    mockNoAccounts = false;
    jest.mocked(useWebviewState).mockReturnValue({
      webviewState: { loading: false, isAppUnavailable: false },
      webviewRef: { current: null },
      setWebviewRef: jest.fn(),
      webviewProps: {},
      webviewPartition: {},
      handleRefresh: jest.fn(),
    } as never);
  });

  it("uses webviewPreloader for non-dapp manifests", () => {
    const { container } = render(<WalletAPIWebview manifest={manifest} />);

    expect(container.querySelector("webview")?.getAttribute("preload")).toBe(
      "file:///fake/path/webviewPreloader.bundle.js",
    );
  });

  it("uses webviewDappPreloader for evm dapp manifests", () => {
    const evmManifest: LiveAppManifest = {
      ...manifest,
      dapp: { provider: "evm", networks: [], nanoApp: "Ethereum" },
    };
    const { container } = render(<WalletAPIWebview manifest={evmManifest} />);

    expect(container.querySelector("webview")?.getAttribute("preload")).toBe(
      "file:///fake/path/webviewDappPreloader.bundle.js",
    );
  });

  it("falls back to webviewPreloader for providers without a preloader bundle yet", () => {
    const solanaManifest: LiveAppManifest = {
      ...manifest,
      dapp: { provider: "solana", networks: [], nanoApp: "Solana" },
    };
    const { container } = render(<WalletAPIWebview manifest={solanaManifest} />);

    expect(container.querySelector("webview")?.getAttribute("preload")).toBe(
      "file:///fake/path/webviewPreloader.bundle.js",
    );
  });
});
