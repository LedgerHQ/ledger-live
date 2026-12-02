/**
 * @jest-environment jsdom
 */
if (typeof globalThis.setImmediate !== "function") {
  // Force React scheduler to avoid MessageChannel in jsdom + detectOpenHandles.
  // @ts-expect-error Test-only polyfill for environments without setImmediate.
  globalThis.setImmediate = (callback: (...args: unknown[]) => void, ...args: unknown[]) => {
    setTimeout(() => callback(...args), 0);
  };
}
// eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
const { renderHook, act, cleanup } = require("@testing-library/react");
import { useEffect } from "react";
import { WalletAPIServer } from "@ledgerhq/wallet-api-server";
import type { AccountNamesState } from "@domain/entity-account-name";
import { createFixtureAccount } from "../../../mock/fixtures/cryptoCurrencies";
import type { TrackingAPI } from "../../tracking";
import type { useWalletAPIServerOptions } from "../types";
import { BridgeSession } from "../../bridgeSession";

const accountNames: AccountNamesState = new Map();

const mockSetHandler = jest.fn();
const mockSetConfig = jest.fn();
const mockSetPermissions = jest.fn();
const mockSetCustomHandlers = jest.fn();
const mockServerConstructor = jest.fn();

jest.mock("@ledgerhq/wallet-api-server", () => ({
  WalletAPIServer: jest.fn().mockImplementation((...args: unknown[]) => {
    mockServerConstructor(...args);
    return {
      setHandler: mockSetHandler,
      setConfig: mockSetConfig,
      setPermissions: mockSetPermissions,
      setCustomHandlers: mockSetCustomHandlers,
    };
  }),
}));

jest.mock("react-redux", () => ({
  useDispatch: jest.fn().mockReturnValue(jest.fn()),
}));

jest.mock("@features/platform-feature-flags", () => ({
  useFeatureFlags: jest.fn().mockReturnValue({ someFlag: { enabled: true } }),
}));

jest.mock("../../../modularDrawer/hooks/useCurrenciesUnderFeatureFlag", () => ({
  useCurrenciesUnderFeatureFlag: jest.fn().mockReturnValue({
    featureFlaggedCurrencies: {},
    deactivatedCurrencyIds: new Set(),
  }),
}));

const mockFeatureFlagsHandlers = jest
  .fn()
  .mockReturnValue({ "custom.featureFlags.get": jest.fn() });
jest.mock("../../FeatureFlags", () => ({
  handlers: (...args: unknown[]) => mockFeatureFlagsHandlers(...args),
}));

jest.mock("../../converters", () => ({
  ...jest.requireActual("../../converters"),
  setWalletApiIdForAccountId: jest.fn(),
}));

const mockTransportSubject = {
  subscribe: jest.fn(),
  complete: jest.fn(),
  next: jest.fn(),
  pipe: jest.fn().mockReturnThis(),
};
const mockOpenTransportAsSubject = jest.fn((..._args: unknown[]) => mockTransportSubject);
jest.mock("../../../hw/openTransportAsSubject", () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockOpenTransportAsSubject(...args),
}));

jest.mock("@domain/api-currency-token", () => ({
  cryptoAssetsApi: {
    endpoints: {
      getTokensData: { initiate: jest.fn() },
    },
  },
}));

jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  getCryptoAssetsStore: jest.fn().mockReturnValue({
    findTokenById: jest.fn().mockResolvedValue(null),
  }),
}));

jest.mock("../../../currencies", () => ({
  listSupportedCurrencies: jest.fn().mockReturnValue([]),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
const { useWalletAPIServer } = require("../useWalletAPIServer");

function createDefaultOptions(
  overrides?: Partial<useWalletAPIServerOptions>,
): useWalletAPIServerOptions {
  const tracking = createMockTracking();
  return {
    accountNames,
    manifest: {
      id: "test-app",
      private: false,
      name: "Test App",
      url: "https://test.app",
      homepageUrl: "https://test.app",
      supportUrl: "https://test.app",
      icon: null,
      platforms: ["desktop"],
      apiVersion: "1.0.0",
      manifestVersion: "1.0.0",
      branch: "debug",
      params: undefined,
      categories: [],
      currencies: "*",
      content: {
        shortDescription: { en: "test" },
        description: { en: "test" },
      },
      permissions: [],
      domains: [],
      visibility: "complete" as const,
    },
    accounts: [createFixtureAccount("01"), createFixtureAccount("02")],
    tracking,
    config: {
      appId: "test-app-id",
      userId: "test-user-id",
      tracking: false,
      wallet: { name: "ledger-live-desktop", version: "1.0.0" },
    },
    webviewHook: {
      reload: jest.fn(),
    },
    bridgeSession: new BridgeSession("https://test.app", jest.fn()),
    uiHook: {},
    ...overrides,
  };
}

function getHandler(name: string) {
  const calls = mockSetHandler.mock.calls.filter(([n]) => n === name);
  return calls[calls.length - 1]?.[1];
}

describe("useWalletAPIServer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe("returned shape", () => {
    it("returns server and the expected callbacks", () => {
      const options = createDefaultOptions();
      const { result } = renderHook(() => useWalletAPIServer(options));

      expect(result.current).toHaveProperty("server");
      expect(typeof result.current.onLoad).toBe("function");
      expect(typeof result.current.onReload).toBe("function");
      expect(typeof result.current.onLoadError).toBe("function");
      expect(result.current.widgetLoaded).toBe(false);
    });

    it("creates the WalletAPIServer once with the bridge session, config and merged handlers", () => {
      const options = createDefaultOptions();
      const { rerender } = renderHook(props => useWalletAPIServer(props), {
        initialProps: options,
      });

      expect(mockServerConstructor).toHaveBeenCalledTimes(1);
      const [transport, config, third, customHandlers] = mockServerConstructor.mock.calls[0];
      expect(transport).toBe(options.bridgeSession);
      expect(config).toBe(options.config);
      expect(third).toBeUndefined();
      expect(customHandlers).toHaveProperty(["custom.featureFlags.get"]);

      rerender({ ...options });
      expect(mockServerConstructor).toHaveBeenCalledTimes(1);
    });
  });

  describe("bridge session", () => {
    it("delivers the session messages once the server handlers are registered", async () => {
      const options = createDefaultOptions();
      let handlersAtDelivery = 0;
      options.bridgeSession.deliver(() => {
        handlersAtDelivery = mockSetHandler.mock.calls.length;
      });

      renderHook(() => useWalletAPIServer(options));
      await act(async () => {});

      expect(handlersAtDelivery).toBeGreaterThan(0);
      expect(handlersAtDelivery).toBe(mockSetHandler.mock.calls.length);
    });

    it("delivers them after the effects of the hooks the host calls next (e.g. a dapp transport)", async () => {
      const options = createDefaultOptions();
      let isNextHookReady = false;
      let wasReadyAtDelivery: boolean | undefined;
      options.bridgeSession.deliver(() => {
        wasReadyAtDelivery = isNextHookReady;
      });

      renderHook(() => {
        useWalletAPIServer(options);
        useEffect(() => {
          isNextHookReady = true;
        }, []);
      });
      await act(async () => {});

      expect(wasReadyAtDelivery).toBe(true);
    });

    it("runs a new server, with its handlers, config and permissions, for each bridge session", () => {
      const options = createDefaultOptions();
      const { rerender, result } = renderHook(props => useWalletAPIServer(props), {
        initialProps: options,
      });
      const firstServer = result.current.server;
      const handlersPerServer = mockSetHandler.mock.calls.length;
      const nextSession = new BridgeSession("https://other.test.app", jest.fn());

      rerender({ ...options, bridgeSession: nextSession });

      expect(result.current.server).not.toBe(firstServer);
      expect(jest.mocked(WalletAPIServer).mock.calls[1][0]).toBe(nextSession);
      expect(mockSetHandler.mock.calls.length).toBe(2 * handlersPerServer);
      expect(mockSetConfig).toHaveBeenCalledTimes(2);
      expect(mockSetPermissions).toHaveBeenCalledTimes(2);
    });

    it("does not open a UI flow once the session is closed", () => {
      const uiAccountRequest = jest.fn();
      const options = createDefaultOptions({ uiHook: { "account.request": uiAccountRequest } });
      renderHook(() => useWalletAPIServer(options));

      options.bridgeSession.close();
      void getHandler("account.request")({});

      expect(uiAccountRequest).not.toHaveBeenCalled();
    });
  });

  describe("widget lifecycle", () => {
    it("sets widgetLoaded to true and tracks success on onLoad", () => {
      const options = createDefaultOptions();
      const { result } = renderHook(() => useWalletAPIServer(options));

      act(() => result.current.onLoad());

      expect(result.current.widgetLoaded).toBe(true);
      expect(options.tracking.loadSuccess).toHaveBeenCalledWith(options.manifest);
    });

    it("resets widgetLoaded, reloads webview and tracks on onReload", () => {
      const options = createDefaultOptions();
      const { result } = renderHook(() => useWalletAPIServer(options));

      act(() => result.current.onLoad());
      expect(result.current.widgetLoaded).toBe(true);

      act(() => result.current.onReload());

      expect(result.current.widgetLoaded).toBe(false);
      expect(options.webviewHook.reload).toHaveBeenCalledTimes(1);
      expect(options.tracking.reload).toHaveBeenCalledWith(options.manifest);
    });

    it("tracks load failure on onLoadError", () => {
      const options = createDefaultOptions();
      const { result } = renderHook(() => useWalletAPIServer(options));

      act(() => result.current.onLoadError());

      expect(options.tracking.loadFail).toHaveBeenCalledWith(options.manifest);
    });

    it("tracks load on mount", () => {
      const options = createDefaultOptions();
      renderHook(() => useWalletAPIServer(options));

      expect(options.tracking.load).toHaveBeenCalledWith(options.manifest);
    });

    it("does not track load again when the same live app manifest is replaced", () => {
      const options = createDefaultOptions();
      const { rerender } = renderHook(props => useWalletAPIServer(props), {
        initialProps: options,
      });

      expect(options.tracking.load).toHaveBeenCalledTimes(1);

      rerender({ ...options, manifest: { ...options.manifest, name: "Renamed App" } });

      expect(options.tracking.load).toHaveBeenCalledTimes(1);
    });

    it("tracks load when the live app id changes", () => {
      const options = createDefaultOptions();
      const { rerender } = renderHook(props => useWalletAPIServer(props), {
        initialProps: options,
      });

      rerender({ ...options, manifest: { ...options.manifest, id: "other-app" } });

      expect(options.tracking.load).toHaveBeenCalledTimes(2);
    });
  });

  describe("server side-effect syncing", () => {
    it("registers the full set of handlers", () => {
      const options = createDefaultOptions();
      renderHook(() => useWalletAPIServer(options));

      const registered = mockSetHandler.mock.calls.map(([name]) => name);
      [
        "currency.list",
        "account.list",
        "account.request",
        "account.receive",
        "message.sign",
        "storage.get",
        "storage.set",
        "bitcoin.signPsbt",
        "transaction.sign",
        "transaction.signRaw",
        "transaction.signAndBroadcast",
        "device.transport",
        "device.select",
        "device.open",
        "device.exchange",
        "device.close",
        "bitcoin.getAddress",
        "bitcoin.getAddresses",
        "bitcoin.getPublicKey",
        "bitcoin.getXPub",
        "account.getPublicKey",
        "account.getMaxSpendable",
        "exchange.start",
        "exchange.complete",
      ].forEach(name => expect(registered).toContain(name));
    });

    it("syncs config, permissions and custom handlers on mount", () => {
      const options = createDefaultOptions();
      renderHook(() => useWalletAPIServer(options));

      expect(mockSetConfig).toHaveBeenCalledWith(options.config);
      expect(mockSetPermissions).toHaveBeenCalledWith({ methodIds: options.manifest.permissions });
      expect(mockSetCustomHandlers).toHaveBeenCalledTimes(1);
    });

    it("re-syncs config when the config prop changes", () => {
      const { rerender } = renderHook(props => useWalletAPIServer(props), {
        initialProps: createDefaultOptions(),
      });
      expect(mockSetConfig).toHaveBeenCalledTimes(1);

      const newConfig = {
        appId: "other",
        userId: "other-user",
        tracking: true,
        wallet: { name: "ledger-live-desktop", version: "2.0.0" },
      };
      act(() => {
        rerender(createDefaultOptions({ config: newConfig }));
      });

      expect(mockSetConfig).toHaveBeenLastCalledWith(newConfig);
    });
  });

  describe("custom handlers", () => {
    it("merges caller-provided custom handlers with the feature flags handlers", () => {
      const customHandler = jest.fn();
      const options = createDefaultOptions({
        customHandlers: { "custom.thing": customHandler } as unknown as never,
      });
      renderHook(() => useWalletAPIServer(options));

      const mergedArg = mockSetCustomHandlers.mock.calls[0][0];
      expect(mergedArg).toHaveProperty(["custom.featureFlags.get"]);
      expect(mergedArg).toHaveProperty(["custom.thing"]);
    });
  });

  describe("device transport", () => {
    it("opens a device transport via device.open and subscribes", () => {
      const options = createDefaultOptions();
      renderHook(() => useWalletAPIServer(options));

      const open = getHandler("device.open");
      const result = open({ deviceId: "device-1" });

      expect(mockOpenTransportAsSubject).toHaveBeenCalledWith({ deviceId: "device-1" });
      expect(mockTransportSubject.subscribe).toHaveBeenCalled();
      expect(result).toBe("1");
    });

    it("rejects device.exchange when no device is opened", async () => {
      const options = createDefaultOptions();
      renderHook(() => useWalletAPIServer(options));

      // closing first clears any transport opened by a previous test in the suite
      const close = getHandler("device.close");
      await close({ transportId: "t" }).catch(() => undefined);

      const exchange = getHandler("device.exchange");
      await expect(exchange({ apduHex: "00" })).rejects.toThrow("No device opened");
    });

    it("performs an exchange and resolves on a device-response event", async () => {
      const options = createDefaultOptions();
      renderHook(() => useWalletAPIServer(options));

      // open to populate the transport ref
      getHandler("device.open")({ deviceId: "device-1" });

      // emulate the rxjs pipe(first(...)).subscribe by invoking next with a response
      mockTransportSubject.subscribe.mockImplementationOnce(observer => {
        observer.next({ type: "device-response", data: "apduResponse" });
      });

      const exchange = getHandler("device.exchange");
      await expect(exchange({ apduHex: "abcd" })).resolves.toBe("apduResponse");
      expect(mockTransportSubject.next).toHaveBeenCalledWith({
        type: "input-frame",
        apduHex: "abcd",
      });
    });

    it("rejects an exchange on an error event", async () => {
      const options = createDefaultOptions();
      renderHook(() => useWalletAPIServer(options));

      getHandler("device.open")({ deviceId: "device-1" });

      mockTransportSubject.subscribe.mockImplementationOnce(observer => {
        observer.next({ type: "error", error: new Error("boom") });
      });

      const exchange = getHandler("device.exchange");
      await expect(exchange({ apduHex: "abcd" })).rejects.toThrow("boom");
    });

    it("does not open the device for a connection that completes after the session is closed", () => {
      let onDeviceConnected: (result: unknown) => void = () => {};
      const uiDeviceTransport = jest.fn(({ onSuccess }) => {
        onDeviceConnected = onSuccess;
      });
      const options = createDefaultOptions({ uiHook: { "device.transport": uiDeviceTransport } });
      renderHook(() => useWalletAPIServer(options));

      void getHandler("device.transport")({ appName: "Ethereum" });
      options.bridgeSession.close();
      onDeviceConnected({ device: { deviceId: "device", modelId: "nanoX" } });

      expect(uiDeviceTransport).toHaveBeenCalledTimes(1);
      expect(mockOpenTransportAsSubject).not.toHaveBeenCalled();
    });

    it("keeps the device transport of the session when the manifest is updated", () => {
      let onDeviceConnected: (result: unknown) => void = () => {};
      const uiDeviceTransport = jest.fn(({ onSuccess }) => {
        onDeviceConnected = onSuccess;
      });
      const options = createDefaultOptions({ uiHook: { "device.transport": uiDeviceTransport } });
      const { rerender } = renderHook(props => useWalletAPIServer(props), {
        initialProps: options,
      });
      void getHandler("device.transport")({ appName: "Ethereum" });
      onDeviceConnected({ device: { deviceId: "device", modelId: "nanoX" } });
      expect(mockOpenTransportAsSubject).toHaveBeenCalledTimes(1);

      rerender({ ...options, manifest: { ...options.manifest, name: "Renamed" } });
      expect(mockTransportSubject.complete).not.toHaveBeenCalled();

      rerender({
        ...options,
        bridgeSession: new BridgeSession("https://other.test.app", jest.fn()),
      });
      expect(mockTransportSubject.complete).toHaveBeenCalledTimes(1);
    });

    it("closes an opened device via device.close", async () => {
      const options = createDefaultOptions();
      renderHook(() => useWalletAPIServer(options));

      getHandler("device.open")({ deviceId: "device-1" });

      const close = getHandler("device.close");
      await expect(close({ transportId: "transport-1" })).resolves.toBe("transport-1");
      expect(mockTransportSubject.complete).toHaveBeenCalled();
    });
  });

  describe("uiHook wiring", () => {
    it("registers account.request even when the uiHook callback is missing", () => {
      const options = createDefaultOptions({ uiHook: {} });
      renderHook(() => useWalletAPIServer(options));

      const registered = mockSetHandler.mock.calls.map(([name]) => name);
      expect(registered).toContain("account.request");
    });

    it("registers handlers when uiHook callbacks are provided", () => {
      const options = createDefaultOptions({
        uiHook: {
          "account.request": jest.fn(),
          "message.sign": jest.fn(),
        },
      });
      renderHook(() => useWalletAPIServer(options));

      const registered = mockSetHandler.mock.calls.map(([name]) => name);
      expect(registered).toContain("account.request");
      expect(registered).toContain("message.sign");
    });
  });
});

function createMockTracking(): TrackingAPI {
  const cache: Record<string, jest.Mock> = {};
  return new Proxy(
    {},
    {
      get: (_target, prop: string) => {
        if (!cache[prop]) {
          cache[prop] = jest.fn();
        }
        return cache[prop];
      },
    },
  ) as unknown as TrackingAPI;
}
