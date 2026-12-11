import { importState } from "@shared/feature-flags";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { createKeyRingClient } from "@features/platform-key-ring";
import { useKeyRingCloudSync } from "@features/platform-wallet-sync";
import { useKeyRingClient } from "./useKeyRingClient";
import { useCloudSyncSDK } from "./useWatchWalletSync";

jest.mock("@features/platform-key-ring", () => ({
  ...jest.requireActual("@features/platform-key-ring"),
  createKeyRingClient: jest.fn(() =>
    jest.requireActual("@features/platform-key-ring/testing").fakeKeyRingClient(),
  ),
}));
jest.mock("@features/platform-wallet-sync", () => {
  const actual = jest.requireActual("@features/platform-wallet-sync");
  return { ...actual, useKeyRingCloudSync: jest.fn(actual.useKeyRingCloudSync) };
});
jest.mock("./useInstanceName", () => ({ useInstanceName: () => "Mobile instance" }));

const PRODUCTION = getWalletSyncEnvironmentParams("PROD");
const STAGING = getWalletSyncEnvironmentParams("STAGING");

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

  it("should build the client and the Cloud Sync client of the flag's environment, and rebuild them when it changes", () => {
    const { result, rerender, store } = renderHook(
      () => ({ keyRing: useKeyRingClient(), cloudSync: useCloudSyncSDK() }),
      {
        overrideInitialState: withFlagOverrides({
          llmWalletSync: {
            enabled: true,
            params: { environment: "PROD", watchConfig: {}, learnMoreLink: "" },
          },
        }),
      },
    );
    const productionKeyRing = result.current.keyRing;

    expect(lastClientBaseUrl()).toBe(PRODUCTION.trustchainApiBaseUrl);
    expect(lastCloudSyncBaseUrl()).toBe(PRODUCTION.cloudSyncApiBaseUrl);

    act(() => {
      const featureFlags = store.getState().featureFlags;
      const walletSync = featureFlags.resolved.llmWalletSync;
      const params = { environment: "STAGING" as const, watchConfig: {}, learnMoreLink: "" };
      store.dispatch(
        importState({
          ...featureFlags,
          resolved: { ...featureFlags.resolved, llmWalletSync: { ...walletSync, params } },
        }),
      );
    });

    expect(lastClientBaseUrl()).toBe(STAGING.trustchainApiBaseUrl);
    expect(lastCloudSyncBaseUrl()).toBe(STAGING.cloudSyncApiBaseUrl);
    expect(result.current.keyRing).not.toBe(productionKeyRing);

    const stagingKeyRing = result.current.keyRing;
    const clientBuilds = jest.mocked(createKeyRingClient).mock.calls.length;
    rerender({});

    expect(result.current.keyRing).toBe(stagingKeyRing);
    expect(createKeyRingClient).toHaveBeenCalledTimes(clientBuilds);
  });

  it("should give every consumer of the same environment one client, so they share its lifecycle", () => {
    const { result } = renderHook(() => ({
      first: useKeyRingClient(),
      second: useKeyRingClient(),
    }));

    expect(result.current.second).toBe(result.current.first);
    expect(createKeyRingClient).toHaveBeenCalledTimes(1);
  });
});
