import { renderHook } from "tests/testSetup";
import type {
  KeyRingClient,
  KeyRingRotationHandler,
  KeyRingRuntime,
} from "@features/platform-key-ring";
import type { KeyRingClientSetup } from "./useKeyRingClientSetup";

const RUNTIME = { kind: "KeyRingRuntime" } as KeyRingRuntime;
const OTHER_RUNTIME = { kind: "KeyRingRuntime" } as KeyRingRuntime;

const PRODUCTION_SETUP: KeyRingClientSetup = {
  isMockEnv: false,
  instanceName: "Desktop instance",
  trustchainApiBaseUrl: "https://trustchain.production",
  cloudSyncApiBaseUrl: "https://cloud-sync.production",
  getCurrentWSState: () => ({ data: null, version: 0 }),
  runtime: RUNTIME,
};
const STAGING_SETUP: KeyRingClientSetup = {
  ...PRODUCTION_SETUP,
  trustchainApiBaseUrl: "https://trustchain.staging",
  cloudSyncApiBaseUrl: "https://cloud-sync.staging",
};

const mockCurrentSetup = { current: PRODUCTION_SETUP };
// Each fake client keeps the rotation handlers registered on it, like the real lifecycle does.
const mockRotationHandlers = new Map<KeyRingClient, Set<KeyRingRotationHandler>>();
jest.mock("@features/platform-key-ring", () => {
  const { fakeKeyRingClient } = jest.requireActual("@features/platform-key-ring/testing");
  return {
    ...jest.requireActual("@features/platform-key-ring"),
    createKeyRingClient: jest.fn(() => {
      const handlers = new Set<KeyRingRotationHandler>();
      const client: KeyRingClient = fakeKeyRingClient({
        lifecycle: {
          onKeyRotation: (handler: KeyRingRotationHandler) => {
            handlers.add(handler);
            return () => handlers.delete(handler);
          },
          subscribe: () => () => undefined,
        },
      });
      mockRotationHandlers.set(client, handlers);
      return client;
    }),
  };
});
jest.mock("@features/platform-wallet-sync", () => ({
  ...jest.requireActual("@features/platform-wallet-sync"),
  registerRotationReencryption: jest.fn((client: KeyRingClient) =>
    client.lifecycle.onKeyRotation(jest.fn()),
  ),
}));
jest.mock("./useKeyRingClientSetup", () => ({
  useKeyRingClientSetup: () => mockCurrentSetup.current,
}));

// The client is cached per module: each test starts from a fresh one.
async function importFreshHooks() {
  jest.resetModules();
  const { keyRingDeviceBridge } = await import("../keyRingDeviceBridge");
  const { createKeyRingClient } = await import("@features/platform-key-ring");
  const { registerRotationReencryption } = await import("@features/platform-wallet-sync");
  return {
    ...(await import("./useKeyRingClient")),
    keyRingDeviceBridge,
    createKeyRingClient: jest.mocked(createKeyRingClient),
    registerRotationReencryption: jest.mocked(registerRotationReencryption),
  };
}

describe("useKeyRingClient", () => {
  beforeEach(() => {
    mockCurrentSetup.current = PRODUCTION_SETUP;
  });

  it("should build the client with the setup of the render", async () => {
    const { useKeyRingClient, keyRingDeviceBridge, createKeyRingClient } = await importFreshHooks();

    const { result } = renderHook(() => useKeyRingClient());

    expect(createKeyRingClient).toHaveBeenCalledTimes(1);
    expect(createKeyRingClient).toHaveBeenCalledWith({
      mock: false,
      instanceName: "Desktop instance",
      apiBaseUrl: "https://trustchain.production",
      deviceBridge: keyRingDeviceBridge,
      runtime: RUNTIME,
    });
    expect(result.current).toBe(createKeyRingClient.mock.results[0].value);
  });

  it("should register the rotation re-encryption on the client with the cloud sync url", async () => {
    const { useKeyRingClient, createKeyRingClient, registerRotationReencryption } =
      await importFreshHooks();

    renderHook(() => useKeyRingClient());

    expect(registerRotationReencryption).toHaveBeenCalledTimes(1);
    expect(registerRotationReencryption).toHaveBeenCalledWith(
      createKeyRingClient.mock.results[0].value,
      {
        cloudSyncApiBaseUrl: "https://cloud-sync.production",
        getCurrentWSState: PRODUCTION_SETUP.getCurrentWSState,
      },
    );
  });

  it("should keep the client while the setup does not change", async () => {
    const { useKeyRingClient, createKeyRingClient } = await importFreshHooks();
    const { result, rerender } = renderHook(() => useKeyRingClient());
    const first = result.current;

    mockCurrentSetup.current = { ...PRODUCTION_SETUP };
    rerender({});
    const later = renderHook(() => useKeyRingClient());

    expect(result.current).toBe(first);
    expect(later.result.current).toBe(first);
    expect(createKeyRingClient).toHaveBeenCalledTimes(1);
  });

  it("should rebuild the client on the new url when the flag environment changes", async () => {
    const { useKeyRingClient, createKeyRingClient, registerRotationReencryption } =
      await importFreshHooks();
    const { result, rerender } = renderHook(() => useKeyRingClient());
    const first = result.current;

    mockCurrentSetup.current = STAGING_SETUP;
    rerender({});

    expect(result.current).not.toBe(first);
    expect(createKeyRingClient).toHaveBeenCalledTimes(2);
    expect(createKeyRingClient).toHaveBeenLastCalledWith(
      expect.objectContaining({ apiBaseUrl: "https://trustchain.staging" }),
    );
    expect(registerRotationReencryption).toHaveBeenLastCalledWith(
      result.current,
      expect.objectContaining({ cloudSyncApiBaseUrl: "https://cloud-sync.staging" }),
    );
  });

  it("should keep the client and its name when the instance is renamed", async () => {
    const { useKeyRingClient, createKeyRingClient } = await importFreshHooks();
    const { result, rerender } = renderHook(() => useKeyRingClient());
    const first = result.current;

    mockCurrentSetup.current = { ...PRODUCTION_SETUP, instanceName: "Renamed instance" };
    rerender({});

    expect(result.current).toBe(first);
    expect(createKeyRingClient).toHaveBeenCalledTimes(1);
  });

  it("should keep the rotation re-encryption of a replaced client for an operation still running on it", async () => {
    const { useKeyRingClient } = await importFreshHooks();
    const { result, rerender } = renderHook(() => useKeyRingClient());
    const clientRunningTheRemoval = result.current;

    mockCurrentSetup.current = STAGING_SETUP;
    rerender({});

    expect(result.current).not.toBe(clientRunningTheRemoval);
    expect(mockRotationHandlers.get(clientRunningTheRemoval)?.size).toBe(1);
    expect(mockRotationHandlers.get(result.current)?.size).toBe(1);
  });

  it("should rebuild the client for another store runtime", async () => {
    const { useKeyRingClient, createKeyRingClient } = await importFreshHooks();
    const { result, rerender } = renderHook(() => useKeyRingClient());
    const first = result.current;

    mockCurrentSetup.current = { ...PRODUCTION_SETUP, runtime: OTHER_RUNTIME };
    rerender({});

    expect(result.current).not.toBe(first);
    expect(createKeyRingClient).toHaveBeenLastCalledWith(
      expect.objectContaining({ runtime: OTHER_RUNTIME }),
    );
  });
});
