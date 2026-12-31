import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { BridgeSession } from "@ledgerhq/live-common/wallet-api/bridgeSession";
import { withSessionSignal } from "@ledgerhq/live-common/wallet-api/react/useWalletAPIServer";
import { act, renderHook, renderHookWithLiveAppProvider, withFlagOverrides } from "tests/testSetup";
import { closeModal, openModal } from "~/renderer/actions/modals";
import { openPlatformAppInfoDrawer } from "~/renderer/actions/UI";
import { usePTXCustomHandlers } from "~/renderer/components/WebPTXPlayer/CustomHandlers";
import { useSignatureOwnership } from "../hooks/useSignatureOwnership";
import { deviceOwnership, DrawerClosedError, ExchangeDeviceBusy } from "../session";
import { fromAccount } from "../utils/exchangeRequest.mock";

const manifest: LiveAppManifest = {
  id: "exchange",
  name: "Exchange",
  url: "https://exchange.example",
  homepageUrl: "https://exchange.example",
  apiVersion: "^2.0.0",
  manifestVersion: "2",
  branch: "stable",
  platforms: ["desktop"],
  domains: ["https://exchange.example"],
  visibility: "complete",
  categories: [],
  currencies: "*",
  permissions: ["custom.exchange.start", "custom.exchange.error"],
  content: { shortDescription: { en: "Exchange" }, description: { en: "Exchange" } },
};

function signMessage(message: string) {
  return openModal("MODAL_SIGN_MESSAGE", {
    account: fromAccount,
    message: { standard: undefined, message },
    onConfirmationHandler: jest.fn(),
    onFailHandler: jest.fn(),
    onClose: jest.fn(),
  });
}

function setup(allowlisted = true) {
  const { result, store } = renderHookWithLiveAppProvider(
    () => usePTXCustomHandlers(manifest, []),
    {
      initialState: withFlagOverrides({
        lldWalletApiDeviceIntentExchange: {
          enabled: true,
          params: {
            enabledManifestIds: allowlisted ? [manifest.id] : ["other"],
            variantId: "test",
          },
        },
      }),
    },
  );
  const bridge = new BridgeSession(manifest.url.toString(), jest.fn());
  const handlers = withSessionSignal(bridge, result.current);
  const context = {
    config: {
      userId: "test",
      appId: manifest.id,
      tracking: false,
      wallet: { name: "test", version: "2" },
    },
  };
  const call = async (method: "custom.exchange.start" | "custom.exchange.error", params: unknown) =>
    handlers[method]({ id: "1", jsonrpc: "2.0", method, params }, context, {});
  return {
    bridge,
    store,
    drawerOpen: () => store.getState().UI.platformAppDrawer.isOpen,
    start: () => call("custom.exchange.start", { exchangeType: "SELL", provider: "provider" }),
    report: () => call("custom.exchange.error", { name: "Error", message: "payload unavailable" }),
  };
}

describe("exchange bridge ownership", () => {
  afterEach(() => {
    const dialog = deviceOwnership.getSnapshot();
    if (dialog) deviceOwnership.dismiss(dialog);
  });

  it("reserves the requesting bridge before async initialization and releases it on reset", async () => {
    const a = setup();
    const b = setup();
    const first = a.start();
    expect(deviceOwnership.getSnapshot()?.signal).toBe(a.bridge.signal);
    await expect(b.start()).rejects.toBeInstanceOf(ExchangeDeviceBusy);
    await expect(b.report()).rejects.toBeInstanceOf(ExchangeDeviceBusy);
    a.bridge.close();
    await expect(first).rejects.toBeInstanceOf(DrawerClosedError);
    expect(deviceOwnership.getSnapshot()).toBeNull();
    const second = b.start();
    await expect(a.start()).rejects.toBeInstanceOf(DrawerClosedError);
    expect(deviceOwnership.getSnapshot()?.signal).toBe(b.bridge.signal);
    b.bridge.close();
    await expect(second).rejects.toBeInstanceOf(DrawerClosedError);
  });

  it("settles the standalone error RPC without acquiring a device session", async () => {
    const { report, bridge } = setup();
    await expect(report()).resolves.toBeUndefined();
    expect(deviceOwnership.getSnapshot()).toBeNull();
    bridge.close();
    await expect(report()).rejects.toBeInstanceOf(DrawerClosedError);
  });

  it("does not attribute an unbound error RPC to a newer swap on the same bridge", async () => {
    const { bridge, report } = setup();
    const store = deviceOwnership.claimExchange(bridge.signal, manifest, async () => ({
      appName: "Exchange",
      dependencies: [],
      requireLatestFirmware: true,
    }));
    store.start({
      exchangeParams: { exchangeType: "SWAP", provider: "changelly", exchange: {} },
      continuesOnDevice: true,
      onSuccess: jest.fn(),
      onCancel: jest.fn(),
    });
    await Promise.resolve();
    const phase = store.getSnapshot()?.phase;
    if (phase?.step !== "start") throw new Error("Expected nonce request");
    store.record(phase, {
      status: "started",
      nonce: "new",
      device: { deviceId: "device", modelId: DeviceModelId.nanoX, deviceName: "Nano", wired: true },
    });
    store.completePhase(phase);
    const pending = store.getSnapshot();
    expect(pending?.phase.step).toBe("awaiting-complete");
    await expect(report()).rejects.toBeInstanceOf(ExchangeDeviceBusy);
    expect(store.getSnapshot()).toBe(pending);
  });

  it.each([true, false])(
    "keeps the first exchange owner during mixed rollout (DIE first: %s)",
    async dieFirst => {
      const owner = setup(dieFirst);
      const competitor = setup(!dieFirst);
      const first = owner.start();
      expect(owner.drawerOpen()).toBe(!dieFirst);
      await expect(competitor.start()).rejects.toBeInstanceOf(ExchangeDeviceBusy);
      await expect(competitor.report()).rejects.toBeInstanceOf(ExchangeDeviceBusy);
      expect(competitor.drawerOpen()).toBe(false);
      owner.bridge.close();
      const next = competitor.start();
      await expect(first).rejects.toBeInstanceOf(DrawerClosedError);
      expect(owner.drawerOpen()).toBe(false);
      expect(deviceOwnership.exchanging).toBe(true);
      competitor.bridge.close();
      await expect(next).rejects.toBeInstanceOf(DrawerClosedError);
      expect(deviceOwnership.exchanging).toBe(false);
    },
  );

  it("does not close another drawer when a legacy exchange bridge aborts", async () => {
    const legacy = setup(false);
    const pending = legacy.start();
    act(() => {
      legacy.store.dispatch(openPlatformAppInfoDrawer({ manifest }));
      legacy.bridge.close();
    });
    await expect(pending).rejects.toBeInstanceOf(DrawerClosedError);
    expect(legacy.drawerOpen()).toBe(true);
    expect(deviceOwnership.exchanging).toBe(false);
  });

  it("blocks exchanges during verification and until the selected transport closes", () => {
    const { store } = renderHook(() => useSignatureOwnership(() => false));
    const controller = new AbortController();
    const claim = () => deviceOwnership.claimExchange(controller.signal, manifest);
    act(() => {
      store.dispatch(
        openModal("MODAL_EXCHANGE_CRYPTO_DEVICE", {
          account: fromAccount,
          parentAccount: undefined,
          verifyAddress: true,
          onResult: jest.fn(),
        }),
      );
      expect(claim).toThrow(ExchangeDeviceBusy);
      store.dispatch(closeModal("MODAL_EXCHANGE_CRYPTO_DEVICE"));
      store.dispatch(openModal("MODAL_CONNECT_DEVICE", { onResult: jest.fn() }));
      expect(claim).toThrow(ExchangeDeviceBusy);
      const release = deviceOwnership.acquireDeviceTransport();
      try {
        store.dispatch(closeModal("MODAL_CONNECT_DEVICE"));
        expect(claim).toThrow(ExchangeDeviceBusy);
        expect(() => deviceOwnership.claimLegacyExchange()).toThrow(ExchangeDeviceBusy);
      } finally {
        release();
      }
      claim();
      expect(deviceOwnership.acquireDeviceTransport).toThrow(ExchangeDeviceBusy);
      controller.abort();
    });
  });

  it("releases a replaced signature modal when the visible replacement closes", () => {
    const { store } = renderHook(() => useSignatureOwnership(() => false));
    act(() => {
      store.dispatch(signMessage("first"));
      store.dispatch(signMessage("second"));
      expect(() => deviceOwnership.claimLegacyExchange()).toThrow(ExchangeDeviceBusy);
      store.dispatch(closeModal("MODAL_SIGN_MESSAGE"));
    });
    const controller = new AbortController();
    deviceOwnership.claimExchange(controller.signal, manifest);
    controller.abort();
    expect(deviceOwnership.exchanging).toBe(false);
  });
});
