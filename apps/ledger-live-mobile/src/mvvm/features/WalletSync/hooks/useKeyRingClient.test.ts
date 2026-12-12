import { renderHook } from "@tests/test-renderer";
import { createKeyRingClient } from "@features/platform-key-ring";
import {
  registerRotationReencryption,
  useCloudSyncServiceStatus,
  useKeyRingCloudSync,
  useWalletSyncWatcher,
} from "@features/platform-wallet-sync";
import { useKeyRingClient } from "./useKeyRingClient";
import { useLedgerSyncStatus } from "./useLedgerSyncStatus";
import { useCloudSyncSDK, useWatchWalletSync } from "./useWatchWalletSync";

jest.mock("@features/platform-key-ring", () => ({
  ...jest.requireActual("@features/platform-key-ring"),
  createKeyRingClient: jest.fn(() =>
    jest.requireActual("@features/platform-key-ring/testing").fakeKeyRingClient(),
  ),
}));
jest.mock("@features/platform-wallet-sync", () => {
  const actual = jest.requireActual("@features/platform-wallet-sync");
  return {
    ...actual,
    useKeyRingCloudSync: jest.fn(actual.useKeyRingCloudSync),
    registerRotationReencryption: jest.fn(actual.registerRotationReencryption),
    useCloudSyncServiceStatus: jest.fn(() => ({ error: null, isLoading: false, isError: false })),
    useWalletSyncWatcher: jest.fn(() => ({
      visualPending: false,
      walletSyncError: null,
      onUserRefresh: jest.fn(),
    })),
  };
});
jest.mock("./useInstanceName", () => ({ useInstanceName: () => "Mobile instance" }));

const BACKENDS = {
  prod: {
    keyRingApiBaseUrl: "https://trustchain.api.live.ledger.com",
    cloudSyncApiBaseUrl: "https://cloud-sync.api.live.ledger.com",
  },
  staging: {
    keyRingApiBaseUrl: "https://trustchain-backend.api.ledger-test.com",
    cloudSyncApiBaseUrl: "https://cloud-sync-backend.api.ledger-test.com",
  },
} as const;

function lastClientBaseUrl() {
  return jest.mocked(createKeyRingClient).mock.lastCall?.[0].apiBaseUrl;
}

function lastCloudSyncBaseUrl() {
  return jest.mocked(useKeyRingCloudSync).mock.lastCall?.[0].apiBaseUrl;
}

describe("useKeyRingClient", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(["prod", "staging"] as const)(
    "should point the client, the re-encryption, the Cloud Sync client and the status at the %s backends of the app config",
    ledgerKeyRing => {
      const { keyRingApiBaseUrl, cloudSyncApiBaseUrl } = BACKENDS[ledgerKeyRing];

      renderHook(
        () => ({
          keyRing: useKeyRingClient(),
          cloudSync: useCloudSyncSDK(),
          status: useLedgerSyncStatus(),
        }),
        { ledgerKeyRing },
      );

      expect(lastClientBaseUrl()).toBe(keyRingApiBaseUrl);
      expect(jest.mocked(registerRotationReencryption).mock.lastCall?.[1]).toMatchObject({
        cloudSyncApiBaseUrl,
      });
      expect(lastCloudSyncBaseUrl()).toBe(cloudSyncApiBaseUrl);
      expect(jest.mocked(useCloudSyncServiceStatus).mock.lastCall?.[0]).toBe(cloudSyncApiBaseUrl);
    },
  );

  it("should rebuild the client when another session points at the other backends", () => {
    const { result: prod } = renderHook(() => useKeyRingClient(), { ledgerKeyRing: "prod" });
    const { result: staging } = renderHook(() => useKeyRingClient(), {
      ledgerKeyRing: "staging",
    });

    expect(staging.current).not.toBe(prod.current);
    expect(lastClientBaseUrl()).toBe(BACKENDS.staging.keyRingApiBaseUrl);
  });

  it("should hand the watcher the clients built from the backends of the app config", () => {
    renderHook(() => useWatchWalletSync(), { ledgerKeyRing: "staging" });

    const call = jest.mocked(useWalletSyncWatcher).mock.lastCall;
    if (!call) throw new Error("The watcher did not render");
    expect(lastClientBaseUrl()).toBe(BACKENDS.staging.keyRingApiBaseUrl);
    expect(lastCloudSyncBaseUrl()).toBe(BACKENDS.staging.cloudSyncApiBaseUrl);
    expect(call[0].keyRing).toBe(jest.mocked(createKeyRingClient).mock.results.at(-1)?.value);
    expect(call[0].cloudSync).toBe(jest.mocked(useKeyRingCloudSync).mock.results.at(-1)?.value);
  });

  it("should give every consumer of the same backends one client, so they share its lifecycle", () => {
    const { result } = renderHook(() => ({
      first: useKeyRingClient(),
      second: useKeyRingClient(),
    }));

    expect(result.current.second).toBe(result.current.first);
    expect(createKeyRingClient).toHaveBeenCalledTimes(1);
  });
});
