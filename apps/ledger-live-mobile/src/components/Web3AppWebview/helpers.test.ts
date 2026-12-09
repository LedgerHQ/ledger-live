import BigNumber from "bignumber.js";
import type { AccountLike, Operation } from "@ledgerhq/types-live";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useWebviewState, useUiHook } from "./helpers";
import { getInitialURL } from "@ledgerhq/live-common/wallet-api/helpers";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { NavigatorName, ScreenName } from "~/const";
import prepareSignTransaction from "./liveSDKLogic";
import { isUrlAllowedByManifestDomains } from "@ledgerhq/live-common/wallet-api/manifestDomainUtils";
import { act } from "@testing-library/react-native";
import { BridgeSession } from "@ledgerhq/live-common/wallet-api/bridgeSession";
import { Linking } from "react-native";
import type { ShouldStartLoadRequest } from "react-native-webview/lib/WebViewTypes";
import type { WebViewProps } from "react-native-webview";
import { reportDomainCheckViolation, reportIfStrictlyDisallowed } from "./domainCheckReport";
import { closePlatformExchange } from "./closePlatformExchange";

/** Drives the `llmWalletApiDeviceIntentSign` flag via Redux state (see withFlagOverrides). */
type DeviceIntentSignFlagOverride = {
  enabled: boolean;
  params?: { enabledManifestIds: string[] };
};

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockCanGoBack = jest.fn().mockReturnValue(true);
const mockOpenDrawer = jest.fn();

jest.mock("@ledgerhq/live-common/wallet-api/helpers", () => ({
  getInitialURL: jest.fn(),
  getClientHeaders: jest.fn(() => ({})),
}));

jest.mock("@ledgerhq/live-common/wallet-api/manifestDomainUtils", () => ({
  isUrlAllowedByManifestDomains: jest.fn(() => true),
}));

jest.mock("@ledgerhq/live-common/wallet-api/react/safeGetRefValue", () => ({
  safeGetRefValue: jest.fn(),
  ExchangeType: { 0: "SWAP", SWAP: 0 },
}));

jest.mock("LLM/features/ModularDrawer", () => ({
  useModularDrawerController: jest.fn(() => ({ openDrawer: mockOpenDrawer })),
}));

jest.mock("@react-navigation/native", () => {
  const actual = jest.requireActual("@react-navigation/native");
  return {
    ...actual,
    useNavigation: () => ({ navigate: mockNavigate, goBack: mockGoBack, canGoBack: mockCanGoBack }),
  };
});

jest.mock("@ledgerhq/live-common/wallet-api/ModularDrawer/useDrawerConfiguration", () => ({
  useDrawerConfiguration: jest.fn(() => ({ createDrawerConfiguration: jest.fn(() => ({})) })),
}));

jest.mock("./domainCheckReport", () => ({
  reportDomainCheckViolation: jest.fn(),
  reportDroppedBridgeMessage: jest.fn(),
  reportIfStrictlyDisallowed: jest.fn(),
}));

jest.mock("./closePlatformExchange", () => ({ closePlatformExchange: jest.fn() }));

jest.mock("./liveSDKLogic", () => ({
  __esModule: true,
  default: jest.fn(),
}));

const mockManifest: LiveAppManifest = {
  id: "test-app",
  name: "Test App",
  private: false,
  url: "https://example.com",
  homepageUrl: "https://example.com",
  icon: "",
  platforms: ["ios", "android"],
  providerTestBaseUrl: "",
  providerTestId: "",
  apiVersion: "^2.0.0",
  manifestVersion: "2",
  branch: "stable",
  categories: [],
  currencies: "*",
  content: {
    shortDescription: { en: "Test" },
    description: { en: "Test" },
  },
  permissions: [],
  domains: ["https://example.com"],
  visibility: "complete",
};

const mockGetInitialURL = jest.mocked(getInitialURL);

describe("useWebviewState", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("webviewProps.source.uri", () => {
    it("is set to the URL returned by getInitialURL on mount", () => {
      mockGetInitialURL.mockReturnValue("https://example.com/?theme=dark");

      const { result } = renderHook(() =>
        useWebviewState({ manifest: mockManifest }, null, undefined),
      );

      expect(result.current.webviewProps.source).toMatchObject({
        uri: "https://example.com/?theme=dark",
      });
    });

    it("updates when inputs.goToURL changes (deeplink navigation)", () => {
      // When a live app is already open and the user taps a deeplink that targets
      // a different path in the same app (e.g. Baanx card top-up → card details),
      // the webview must navigate to the new URL
      mockGetInitialURL
        .mockReturnValueOnce("https://example.com/")
        .mockReturnValue("https://example.com/fund?accountId=123");

      let inputs: Record<string, string> | undefined = undefined;
      const { result, rerender } = renderHook(() =>
        useWebviewState({ manifest: mockManifest, inputs }, null, undefined),
      );

      expect(result.current.webviewProps.source).toMatchObject({ uri: "https://example.com/" });

      inputs = { goToURL: "https://example.com/fund?accountId=123" };
      rerender({});

      expect(result.current.webviewProps.source).toMatchObject({
        uri: "https://example.com/fund?accountId=123",
      });
    });

    it("updates when the manifest changes", () => {
      // When the manifest is swapped (e.g. the platform catalog refreshes live app
      // config from the server and a new manifest object is passed down), the webview
      // must navigate to the URL derived from the new manifest
      const updatedManifest: LiveAppManifest = {
        ...mockManifest,
        url: "https://new.example.com",
        domains: ["https://new.example.com"],
      };

      mockGetInitialURL
        .mockReturnValueOnce("https://example.com")
        .mockReturnValue("https://new.example.com");

      let manifest: LiveAppManifest = mockManifest;
      const { result, rerender } = renderHook(() => useWebviewState({ manifest }, null, undefined));

      expect(result.current.webviewProps.source).toMatchObject({ uri: "https://example.com" });

      manifest = updatedManifest;
      rerender({});

      expect(result.current.webviewProps.source).toMatchObject({
        uri: "https://new.example.com",
      });
    });
  });

  describe("domain check reports", () => {
    const request = (url: string, isTopFrame = true) =>
      ({ url, isTopFrame }) as unknown as ShouldStartLoadRequest;

    beforeEach(() => {
      mockGetInitialURL.mockReturnValue("https://example.com/");
    });

    afterEach(() => {
      jest.mocked(isUrlAllowedByManifestDomains).mockImplementation(() => true);
    });

    it("checks every committed main-frame URL against the strict domains", () => {
      const { result } = renderHook(() =>
        useWebviewState({ manifest: mockManifest }, null, undefined),
      );

      act(() => {
        result.current.webviewProps.onNavigationStateChange?.({
          url: "https://evil.com/page",
          title: "",
          loading: false,
          canGoBack: false,
          canGoForward: false,
          lockIdentifier: 0,
          navigationType: "other",
        });
      });

      expect(reportIfStrictlyDisallowed).toHaveBeenCalledWith({
        manifest: mockManifest,
        url: "https://evil.com/page",
        frameType: "main_frame",
        kind: "navigation",
      });
    });

    it("reports a load the domain check blocks", () => {
      const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
      jest
        .mocked(isUrlAllowedByManifestDomains)
        .mockImplementation(url => new URL(url).origin === "https://example.com");
      const { result } = renderHook(() =>
        useWebviewState(
          { manifest: mockManifest, manifestDomainCheckEnabled: true },
          null,
          undefined,
        ),
      );

      expect(result.current.onShouldStartLoadWithRequest(request("https://example.com/next"))).toBe(
        true,
      );
      expect(result.current.onShouldStartLoadWithRequest(request("https://evil.com/"))).toBe(false);
      expect(result.current.onShouldStartLoadWithRequest(request("ledgerlive://discover"))).toBe(
        false,
      );

      expect(reportDomainCheckViolation).toHaveBeenCalledTimes(1);
      expect(reportDomainCheckViolation).toHaveBeenCalledWith({
        manifest: mockManifest,
        url: "https://evil.com/",
        frameType: "main_frame",
        kind: "navigation",
        outcome: "blocked",
      });
      openURL.mockRestore();
    });

    it("reports an initial URL the domain check blocks", () => {
      jest.mocked(isUrlAllowedByManifestDomains).mockReturnValue(false);
      mockGetInitialURL.mockReturnValue("https://evil.com/");

      renderHook(() =>
        useWebviewState(
          { manifest: mockManifest, manifestDomainCheckEnabled: true },
          null,
          undefined,
        ),
      );

      expect(reportDomainCheckViolation).toHaveBeenCalledWith({
        manifest: mockManifest,
        url: "https://evil.com/",
        frameType: "main_frame",
        kind: "navigation",
        outcome: "blocked",
      });
    });

    it("does not report blocks while the domain check is off", () => {
      jest.mocked(isUrlAllowedByManifestDomains).mockReturnValue(false);
      const { result } = renderHook(() =>
        useWebviewState({ manifest: mockManifest }, null, undefined),
      );

      expect(result.current.onShouldStartLoadWithRequest(request("https://evil.com/"))).toBe(true);
      expect(reportDomainCheckViolation).not.toHaveBeenCalled();
    });
  });
});

const shouldStartRequest = (url: string, isTopFrame?: boolean) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  ({ url, isTopFrame }) as ShouldStartLoadRequest;

describe("useWebviewState - onShouldStartLoadWithRequest", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetInitialURL.mockReturnValue("https://example.com");
    jest
      .mocked(isUrlAllowedByManifestDomains)
      .mockImplementation(
        jest.requireActual("@ledgerhq/live-common/wallet-api/manifestDomainUtils")
          .isUrlAllowedByManifestDomains,
      );
  });

  afterAll(() => {
    jest.mocked(isUrlAllowedByManifestDomains).mockImplementation(() => true);
  });

  it("keeps the current behaviour when the flag is off", () => {
    const { result } = renderHook(() =>
      useWebviewState(
        { manifest: mockManifest, manifestDomainCheckEnabled: false },
        null,
        undefined,
      ),
    );

    expect(
      result.current.onShouldStartLoadWithRequest(shouldStartRequest("https://evil.com", true)),
    ).toBe(true);
    expect(
      result.current.onShouldStartLoadWithRequest(shouldStartRequest("http://example.com", true)),
    ).toBe(true);
  });

  it("cancels main-frame loads outside manifest.domains when the flag is on", () => {
    const { result } = renderHook(() =>
      useWebviewState(
        { manifest: mockManifest, manifestDomainCheckEnabled: true },
        null,
        undefined,
      ),
    );
    const { onShouldStartLoadWithRequest } = result.current;

    expect(onShouldStartLoadWithRequest(shouldStartRequest("https://example.com/path", true))).toBe(
      true,
    );
    expect(onShouldStartLoadWithRequest(shouldStartRequest("https://evil.com", true))).toBe(false);
    expect(
      onShouldStartLoadWithRequest(shouldStartRequest("https://example.com.evil.com", true)),
    ).toBe(false);
    expect(onShouldStartLoadWithRequest(shouldStartRequest("http://example.com", true))).toBe(
      false,
    );
    expect(onShouldStartLoadWithRequest(shouldStartRequest("https://evil.com"))).toBe(false);
    expect(onShouldStartLoadWithRequest(shouldStartRequest("https://3ds.bank.com", false))).toBe(
      true,
    );
  });
});

describe("useUiHook - transaction.sign device-intent branching", () => {
  const mockedPrepare = jest.mocked(prepareSignTransaction);
  const mockRequestDeviceIntentSign = jest.fn();
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const account = { id: "js:2:ethereum:0xabc:", type: "Account" } as unknown as AccountLike;
  const preparedTx = { family: "ethereum" };

  beforeEach(() => {
    jest.clearAllMocks();
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    mockedPrepare.mockResolvedValue(preparedTx as never);
  });

  function invokeSign(
    signFlowInfos: { canEditFees: boolean; hasFeesProvided: boolean },
    deviceIntentSignFlag: DeviceIntentSignFlagOverride,
  ) {
    const onSuccess = jest.fn();
    const onError = jest.fn();
    const { result } = renderHook(
      () =>
        useUiHook({
          manifest: mockManifest,
          requestDeviceIntentSign: mockRequestDeviceIntentSign,
          requestDeviceIntentSignMessage: jest.fn(),
          requestDeviceIntentSignRaw: jest.fn(),
          enqueueDeviceConnect: jest.fn(),
        }),
      {
        overrideInitialState: withFlagOverrides({
          llmWalletApiDeviceIntentSign: deviceIntentSignFlag,
        }),
      },
    );
    const promise = result.current["transaction.sign"]!({
      account,
      parentAccount: undefined,
      signFlowInfos: { liveTx: {}, ...signFlowInfos },
      options: { hwAppId: undefined, dependencies: undefined },
      requestGroupId: "wc-topic",
      onSuccess,
      onError,
    });
    return { promise, onSuccess, onError };
  }

  it("navigates to the legacy summary screen when the flag is disabled", async () => {
    await invokeSign({ canEditFees: false, hasFeesProvided: true }, { enabled: false }).promise;

    expect(mockNavigate).toHaveBeenCalledWith(
      NavigatorName.SignTransaction,
      expect.objectContaining({
        screen: ScreenName.SignTransactionSummary,
        params: expect.objectContaining({
          manifestId: mockManifest.id,
          manifestName: mockManifest.name,
        }),
      }),
    );
    expect(mockRequestDeviceIntentSign).not.toHaveBeenCalled();
  });

  it("requests the device-intent signature drawer when the flag is enabled and fees are provided", async () => {
    const { promise, onSuccess, onError } = invokeSign(
      { canEditFees: false, hasFeesProvided: true },
      { enabled: true, params: { enabledManifestIds: ["test-app"] } },
    );
    await promise;

    expect(mockRequestDeviceIntentSign).toHaveBeenCalledWith(
      expect.objectContaining({
        account,
        transaction: preparedTx,
        manifestId: mockManifest.id,
        manifestName: mockManifest.name,
        requestGroupId: "wc-topic",
        onSuccess,
        onError,
      }),
    );
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("requests the drawer even when fees are editable and not provided (no legacy fee-editing buffer)", async () => {
    const { promise } = invokeSign(
      { canEditFees: true, hasFeesProvided: false },
      { enabled: true, params: { enabledManifestIds: ["test-app"] } },
    );
    await promise;

    expect(mockRequestDeviceIntentSign).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("navigates to the legacy summary screen when enabled but the manifest id is not allowlisted", async () => {
    await invokeSign(
      { canEditFees: false, hasFeesProvided: true },
      { enabled: true, params: { enabledManifestIds: ["another-app"] } },
    ).promise;

    expect(mockNavigate).toHaveBeenCalledWith(
      NavigatorName.SignTransaction,
      expect.objectContaining({ screen: ScreenName.SignTransactionSummary }),
    );
    expect(mockRequestDeviceIntentSign).not.toHaveBeenCalled();
  });
});

describe("useUiHook - transaction.signRaw device-intent branching", () => {
  const mockRequestDeviceIntentSignRaw = jest.fn();
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const account = { id: "js:2:cosmos:cosmos1:", type: "Account" } as unknown as AccountLike;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function invokeSignRaw(deviceIntentSignFlag: DeviceIntentSignFlagOverride) {
    const onSuccess = jest.fn();
    const onError = jest.fn();
    const { result } = renderHook(
      () =>
        useUiHook({
          manifest: mockManifest,
          requestDeviceIntentSign: jest.fn(),
          requestDeviceIntentSignMessage: jest.fn(),
          requestDeviceIntentSignRaw: mockRequestDeviceIntentSignRaw,
          enqueueDeviceConnect: jest.fn(),
        }),
      {
        overrideInitialState: withFlagOverrides({
          llmWalletApiDeviceIntentSign: deviceIntentSignFlag,
        }),
      },
    );
    result.current["transaction.signRaw"]!({
      account,
      parentAccount: undefined,
      transaction: "{}",
      broadcast: true,
      options: { hwAppId: "Cosmos", dependencies: ["Ethereum"] },
      requestGroupId: "wc-topic",
      onSuccess,
      onError,
    });
    return { onSuccess, onError };
  }

  it("forwards the manifest through the raw-sign navigator when the flag is disabled", () => {
    invokeSignRaw({ enabled: false });

    expect(mockNavigate).toHaveBeenCalledWith(
      NavigatorName.SignRawTransaction,
      expect.objectContaining({
        screen: ScreenName.SignRawTransactionSelectDevice,
        params: expect.objectContaining({
          manifestId: mockManifest.id,
          manifestName: mockManifest.name,
        }),
      }),
    );
    expect(mockRequestDeviceIntentSignRaw).not.toHaveBeenCalled();
  });

  it("requests the device-intent raw drawer when the flag is enabled", () => {
    const { onSuccess, onError } = invokeSignRaw({
      enabled: true,
      params: { enabledManifestIds: ["test-app"] },
    });

    expect(mockRequestDeviceIntentSignRaw).toHaveBeenCalledWith({
      account,
      parentAccount: undefined,
      transaction: "{}",
      broadcast: true,
      appName: "Cosmos",
      dependencies: ["Ethereum"],
      manifestId: mockManifest.id,
      manifestName: mockManifest.name,
      requestGroupId: "wc-topic",
      onSuccess,
      onError,
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe("useUiHook - message.sign device-intent branching", () => {
  const mockRequestDeviceIntentSignMessage = jest.fn();
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const account = { id: "js:2:ethereum:0xabc:", type: "Account" } as unknown as AccountLike;
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const message = { standard: undefined, message: "hello" } as never;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function invokeMessageSign(deviceIntentSignFlag: DeviceIntentSignFlagOverride) {
    const onSuccess = jest.fn();
    const onError = jest.fn();
    const onCancel = jest.fn();
    const { result } = renderHook(
      () =>
        useUiHook({
          manifest: mockManifest,
          requestDeviceIntentSign: jest.fn(),
          requestDeviceIntentSignMessage: mockRequestDeviceIntentSignMessage,
          requestDeviceIntentSignRaw: jest.fn(),
          enqueueDeviceConnect: jest.fn(),
        }),
      {
        overrideInitialState: withFlagOverrides({
          llmWalletApiDeviceIntentSign: deviceIntentSignFlag,
        }),
      },
    );
    result.current["message.sign"]!({
      account,
      message,
      options: { hwAppId: undefined, dependencies: undefined },
      requestGroupId: "wc-topic",
      onSuccess,
      onError,
      onCancel,
    });
    return { onSuccess, onError, onCancel };
  }

  it("navigates to the SignMessage stack when the flag is disabled", () => {
    invokeMessageSign({ enabled: false });

    expect(mockNavigate).toHaveBeenCalledWith(
      NavigatorName.SignMessage,
      expect.objectContaining({ params: expect.objectContaining({ accountId: account.id }) }),
    );
    expect(mockRequestDeviceIntentSignMessage).not.toHaveBeenCalled();
  });

  it("requests the device-intent message drawer when the flag is enabled", () => {
    const { onSuccess, onError, onCancel } = invokeMessageSign({
      enabled: true,
      params: { enabledManifestIds: ["test-app"] },
    });

    expect(mockRequestDeviceIntentSignMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        account,
        message,
        requestGroupId: "wc-topic",
        onSuccess,
        onError,
        onCancel,
      }),
    );
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe("useUiHook - account.request cancel navigation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function invokeAccountRequest(opts?: {
    onAccountRequestCancel?: () => void;
    onAccountRequestSuccess?: () => void;
  }) {
    const onSuccess = jest.fn();
    const onCancel = jest.fn();
    const { result } = renderHook(() =>
      useUiHook({
        manifest: mockManifest,
        requestDeviceIntentSign: jest.fn(),
        requestDeviceIntentSignMessage: jest.fn(),
        requestDeviceIntentSignRaw: jest.fn(),
        enqueueDeviceConnect: jest.fn(),
        ...opts,
      }),
    );
    result.current["account.request"]!({
      currencyIds: ["ethereum"],
      onSuccess,
      onCancel,
      areCurrenciesFiltered: false,
    });
    const drawerCallArgs = mockOpenDrawer.mock.calls[0]?.[0];
    return { onSuccess, onCancel, drawerCallArgs };
  }

  it("calls onAccountRequestCancel when user cancels", () => {
    const onAccountRequestCancel = jest.fn();
    const { drawerCallArgs } = invokeAccountRequest({ onAccountRequestCancel });
    drawerCallArgs.onCancel();
    expect(onAccountRequestCancel).toHaveBeenCalledTimes(1);
  });

  it("does not throw when no onAccountRequestCancel is provided and user cancels", () => {
    const { drawerCallArgs } = invokeAccountRequest();
    expect(() => drawerCallArgs.onCancel()).not.toThrow();
  });

  it("calls onAccountRequestSuccess when account is selected", () => {
    const onAccountRequestSuccess = jest.fn();
    const { drawerCallArgs, onSuccess } = invokeAccountRequest({ onAccountRequestSuccess });
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    drawerCallArgs.onAccountSelected({ id: "acc-1" } as AccountLike, undefined);
    expect(onAccountRequestSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});

describe("useUiHook - account.request of a closed session", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function openAccountRequest(session: BridgeSession) {
    const onAccountRequestCancel = jest.fn();
    const onAccountRequestSuccess = jest.fn();
    const onSuccess = jest.fn();
    const onCancel = jest.fn();
    const { result } = renderHook(() =>
      useUiHook({
        manifest: mockManifest,
        bridgeSessionRef: { current: session },
        requestDeviceIntentSign: jest.fn(),
        requestDeviceIntentSignMessage: jest.fn(),
        requestDeviceIntentSignRaw: jest.fn(),
        enqueueDeviceConnect: jest.fn(),
        onAccountRequestCancel,
        onAccountRequestSuccess,
      }),
    );
    result.current["account.request"]!({
      currencyIds: ["ethereum"],
      onSuccess,
      onCancel,
      areCurrenciesFiltered: false,
    });
    return {
      drawerCallArgs: mockOpenDrawer.mock.calls[0]?.[0],
      onAccountRequestCancel,
      onAccountRequestSuccess,
      onSuccess,
      onCancel,
    };
  }

  it("does not reach the host when its drawer is cancelled after the session closed", () => {
    const session = new BridgeSession("https://a.com", jest.fn());
    const { drawerCallArgs, onAccountRequestCancel, onCancel } = openAccountRequest(session);

    session.close();
    drawerCallArgs.onCancel();

    expect(onAccountRequestCancel).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("does not select an account for a closed session", () => {
    const session = new BridgeSession("https://a.com", jest.fn());
    const { drawerCallArgs, onAccountRequestSuccess, onSuccess } = openAccountRequest(session);

    session.close();
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    drawerCallArgs.onAccountSelected({ id: "acc-1" } as AccountLike, undefined);

    expect(onAccountRequestSuccess).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("still reaches the host while the session is open", () => {
    const session = new BridgeSession("https://a.com", jest.fn());
    const { drawerCallArgs, onAccountRequestCancel, onCancel } = openAccountRequest(session);

    drawerCallArgs.onCancel();

    expect(onAccountRequestCancel).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

const completeExchange = (uiHook: ReturnType<typeof useUiHook>) =>
  uiHook["exchange.complete"]!({
    exchangeParams: { exchangeType: 0, provider: "p", exchange: {}, transaction: {} } as never,
    onSuccess: jest.fn(),
    onCancel: jest.fn(),
  });

describe("useUiHook - exchange device of a bridge session", () => {
  const device = { deviceId: "device-a", modelId: "nanoX", wired: false } as never;
  const startResult = { startExchangeResult: { nonce: "nonce" }, device } as never;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function renderUiHook(session: BridgeSession) {
    const bridgeSessionRef = { current: session };
    const { result } = renderHook(() =>
      useUiHook({
        manifest: mockManifest,
        bridgeSessionRef,
        requestDeviceIntentSign: jest.fn(),
        requestDeviceIntentSignMessage: jest.fn(),
        requestDeviceIntentSignRaw: jest.fn(),
        enqueueDeviceConnect: jest.fn(),
      }),
    );
    return { result, bridgeSessionRef };
  }

  const lastNavigationParams = () => mockNavigate.mock.calls[mockNavigate.mock.calls.length - 1][1];

  it("hands the device of exchange.start to exchange.complete of the same session", () => {
    const { result } = renderUiHook(new BridgeSession("https://a.com", jest.fn()));

    result.current["exchange.start"]!({
      exchangeType: "SWAP",
      onSuccess: jest.fn(),
      onCancel: jest.fn(),
    });
    act(() => lastNavigationParams().params.onResult(startResult));
    completeExchange(result.current);

    expect(lastNavigationParams().params.device).toBe(device);
  });

  it("does not hand a device selected before a reset to the next origin", () => {
    const session = new BridgeSession("https://a.com", jest.fn());
    const { result, bridgeSessionRef } = renderUiHook(session);

    result.current["exchange.start"]!({
      exchangeType: "SWAP",
      onSuccess: jest.fn(),
      onCancel: jest.fn(),
    });
    act(() => lastNavigationParams().params.onResult(startResult));
    session.close();
    bridgeSessionRef.current = new BridgeSession("https://b.com", jest.fn());
    completeExchange(result.current);

    expect(lastNavigationParams().params.device).toBeUndefined();
  });

  it("ignores an exchange.start result arriving after its session closed", () => {
    const session = new BridgeSession("https://a.com", jest.fn());
    const { result, bridgeSessionRef } = renderUiHook(session);

    result.current["exchange.start"]!({
      exchangeType: "SWAP",
      onSuccess: jest.fn(),
      onCancel: jest.fn(),
    });
    const { onResult } = lastNavigationParams().params;
    session.close();
    bridgeSessionRef.current = new BridgeSession("https://b.com", jest.fn());
    act(() => onResult(startResult));
    completeExchange(result.current);

    expect(lastNavigationParams().params.device).toBeUndefined();
    expect(closePlatformExchange).not.toHaveBeenCalled();
  });
});

const loadStart = (url: string) =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  ({
    nativeEvent: { url, title: "", loading: true, canGoBack: false, canGoForward: false },
  }) as unknown as Parameters<NonNullable<WebViewProps["onLoadStart"]>>[0];

describe("useWebviewState - main frame committed outside manifest.domains", () => {
  const renderWebviewState = (manifestDomainCheckEnabled: boolean) => {
    const stopLoading = jest.fn();
    const hook = renderHook(() =>
      useWebviewState({ manifest: mockManifest, manifestDomainCheckEnabled }, null, undefined),
    );
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    (hook.result.current.webviewRef as { current: unknown }).current = { stopLoading };
    return { ...hook, stopLoading };
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetInitialURL.mockReturnValue("https://example.com");
    jest
      .mocked(isUrlAllowedByManifestDomains)
      .mockImplementation(
        jest.requireActual("@ledgerhq/live-common/wallet-api/manifestDomainUtils")
          .isUrlAllowedByManifestDomains,
      );
  });

  afterAll(() => {
    jest.mocked(isUrlAllowedByManifestDomains).mockImplementation(() => true);
  });

  it("stops the load, unmounts the WebView and reports the block", () => {
    const { result, stopLoading } = renderWebviewState(true);

    act(() => {
      result.current.webviewProps.onLoadStart?.(loadStart("https://evil.com/form"));
    });

    expect(stopLoading).toHaveBeenCalled();
    expect(result.current.isBlockedByDomainCheck).toBe(true);
    expect(reportDomainCheckViolation).toHaveBeenCalledWith({
      manifest: mockManifest,
      url: "https://evil.com/form",
      frameType: "main_frame",
      kind: "navigation",
      outcome: "blocked",
    });
  });

  it("blocks a main frame reported by a navigation state change", () => {
    const { result } = renderWebviewState(true);

    act(() => {
      result.current.webviewProps.onNavigationStateChange?.({
        url: "https://evil.com/",
        title: "",
        loading: false,
        canGoBack: false,
        canGoForward: false,
        lockIdentifier: 0,
        navigationType: "other",
      });
    });

    expect(result.current.isBlockedByDomainCheck).toBe(true);
  });

  it("mounts the WebView again on retry", () => {
    const { result } = renderWebviewState(true);

    act(() => {
      result.current.webviewProps.onLoadStart?.(loadStart("https://evil.com/"));
    });
    act(() => {
      result.current.retryAfterDomainCheckBlock();
    });

    expect(result.current.isBlockedByDomainCheck).toBe(false);
  });

  it.each(["https://example.com/next", "about:blank"])("lets %s through", url => {
    const { result, stopLoading } = renderWebviewState(true);

    act(() => {
      result.current.webviewProps.onLoadStart?.(loadStart(url));
    });

    expect(stopLoading).not.toHaveBeenCalled();
    expect(result.current.isBlockedByDomainCheck).toBe(false);
  });

  it("blocks nothing while the domain check is off", () => {
    const { result, stopLoading } = renderWebviewState(false);

    act(() => {
      result.current.webviewProps.onLoadStart?.(loadStart("https://evil.com/"));
    });

    expect(stopLoading).not.toHaveBeenCalled();
    expect(result.current.isBlockedByDomainCheck).toBe(false);
  });
});

describe("useUiHook - transaction.broadcast", () => {
  it("adds the broadcast operation to the account's pending operations", () => {
    const ethereumAccount = genAccount("swap-broadcast", {
      currency: getCryptoCurrencyById("ethereum"),
      operationsSize: 0,
    });
    const onTransactionBroadcast = jest.fn();
    const { result, store } = renderHook(
      () =>
        useUiHook({
          manifest: mockManifest,
          requestDeviceIntentSign: jest.fn(),
          requestDeviceIntentSignMessage: jest.fn(),
          requestDeviceIntentSignRaw: jest.fn(),
          enqueueDeviceConnect: jest.fn(),
          onTransactionBroadcast,
        }),
      {
        overrideInitialState: state => ({
          ...state,
          accounts: { ...state.accounts, active: [ethereumAccount] },
        }),
      },
    );
    const optimisticOperation: Operation = {
      id: `${ethereumAccount.id}-0xswaphash-OUT`,
      hash: "0xswaphash",
      type: "OUT",
      value: new BigNumber(1),
      fee: new BigNumber(1),
      senders: [],
      recipients: [],
      blockHash: null,
      blockHeight: null,
      accountId: ethereumAccount.id,
      date: new Date(),
      extra: {},
    };

    act(() => {
      result.current["transaction.broadcast"]!(
        ethereumAccount,
        undefined,
        ethereumAccount,
        optimisticOperation,
      );
    });

    const pendingHashes = store
      .getState()
      .accounts.active[0].pendingOperations.map(operation => operation.hash);
    expect(pendingHashes).toEqual(["0xswaphash"]);
    expect(onTransactionBroadcast).toHaveBeenCalledTimes(1);
  });
});

describe.each(["device.transport", "device.select"] as const)(
  "useUiHook - %s device-intent branching",
  method => {
    const mockEnqueueDeviceConnect = jest.fn();

    beforeEach(() => {
      jest.clearAllMocks();
    });

    function invokeDeviceConnect(
      deviceIntentConnectFlag: DeviceIntentSignFlagOverride,
      params?: { appName?: string; devices?: ("stax" | "europa")[] },
    ) {
      const onSuccess = jest.fn();
      const onCancel = jest.fn();
      const canStart = jest.fn(() => true);
      const { result } = renderHook(
        () =>
          useUiHook({
            manifest: mockManifest,
            requestDeviceIntentSign: jest.fn(),
            requestDeviceIntentSignMessage: jest.fn(),
            requestDeviceIntentSignRaw: jest.fn(),
            enqueueDeviceConnect: mockEnqueueDeviceConnect,
          }),
        {
          overrideInitialState: withFlagOverrides({
            llmWalletApiDeviceIntentConnect: deviceIntentConnectFlag,
          }),
        },
      );
      result.current[method]!({
        appName: params?.appName ?? "Ethereum",
        devices: params?.devices,
        canStart,
        onSuccess,
        onCancel,
      });
      return { canStart, onSuccess, onCancel };
    }

    it("navigates to DeviceConnect screen when the flag is disabled", () => {
      const { onSuccess, onCancel } = invokeDeviceConnect(
        { enabled: false },
        { devices: ["stax"] },
      );

      expect(mockNavigate).toHaveBeenCalledWith(ScreenName.DeviceConnect, {
        appName: "Ethereum",
        allowNonOnboardedDevice: true,
        onSuccess,
        onClose: onCancel,
      });
      expect(mockEnqueueDeviceConnect).not.toHaveBeenCalled();
    });

    it("enqueues the device-intent connect drawer when enabled and manifest is allowlisted", () => {
      const { canStart, onSuccess, onCancel } = invokeDeviceConnect(
        { enabled: true, params: { enabledManifestIds: ["test-app"] } },
        { devices: ["stax", "europa"] },
      );

      expect(mockEnqueueDeviceConnect).toHaveBeenCalledWith({
        appName: "Ethereum",
        devices: ["stax", "europa"],
        allowNonOnboardedDevice: true,
        manifestId: mockManifest.id,
        manifestName: mockManifest.name,
        canStart,
        onSuccess,
        onCancel,
      });
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("navigates to DeviceConnect screen when enabled but manifest is not allowlisted", () => {
      const { onSuccess, onCancel } = invokeDeviceConnect(
        { enabled: true, params: { enabledManifestIds: ["other-app"] } },
        { devices: ["stax"] },
      );

      expect(mockNavigate).toHaveBeenCalledWith(ScreenName.DeviceConnect, {
        appName: "Ethereum",
        allowNonOnboardedDevice: true,
        onSuccess,
        onClose: onCancel,
      });
      expect(mockEnqueueDeviceConnect).not.toHaveBeenCalled();
    });
  },
);
