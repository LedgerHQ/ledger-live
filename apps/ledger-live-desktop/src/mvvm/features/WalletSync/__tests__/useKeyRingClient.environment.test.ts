import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";
import { setOverride } from "@shared/feature-flags";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { useKeyRingClient } from "../hooks/useKeyRingClient";
import { useCloudSyncSDK } from "../hooks/useWatchWalletSync";

const mockCreateKeyRingClient = jest.fn();
const mockUseKeyRingCloudSync = jest.fn();

jest.mock("@features/platform-key-ring", () => {
  const { fakeKeyRingClient } = jest.requireActual("@features/platform-key-ring/testing");
  return {
    ...jest.requireActual("@features/platform-key-ring"),
    createKeyRingClient: (config: unknown) => {
      mockCreateKeyRingClient(config);
      return fakeKeyRingClient();
    },
  };
});
jest.mock("@features/platform-wallet-sync", () => ({
  ...jest.requireActual("@features/platform-wallet-sync"),
  useKeyRingCloudSync: (ports: unknown) => {
    mockUseKeyRingCloudSync(ports);
    return {};
  },
}));
jest.mock("../hooks/useInstanceName", () => ({ useInstanceName: () => "Desktop instance" }));

function environmentFlag(environment: "PROD" | "STAGING") {
  return { enabled: true, params: { environment } };
}

// The client and the watcher read the flag environment at render time, until the backends come from the app config.
describe("key ring client environment", () => {
  const production = getWalletSyncEnvironmentParams("PROD");
  const staging = getWalletSyncEnvironmentParams("STAGING");

  beforeEach(() => {
    mockCreateKeyRingClient.mockClear();
    mockUseKeyRingCloudSync.mockClear();
  });

  it("should rebuild the client and the watcher on the new backends when the flag environment changes", () => {
    const { result, store, rerender } = renderHook(
      () => ({ client: useKeyRingClient(), cloudSync: useCloudSyncSDK() }),
      { initialState: withFlagOverrides({ lldWalletSync: environmentFlag("PROD") }) },
    );
    const productionClient = result.current.client;

    expect(mockCreateKeyRingClient).toHaveBeenLastCalledWith(
      expect.objectContaining({ apiBaseUrl: production.trustchainApiBaseUrl }),
    );
    expect(mockUseKeyRingCloudSync).toHaveBeenLastCalledWith(
      expect.objectContaining({ apiBaseUrl: production.cloudSyncApiBaseUrl }),
    );

    act(() => {
      store.dispatch(setOverride({ key: "lldWalletSync", value: environmentFlag("STAGING") }));
    });
    rerender({});

    expect(result.current.client).not.toBe(productionClient);
    expect(mockCreateKeyRingClient).toHaveBeenLastCalledWith(
      expect.objectContaining({ apiBaseUrl: staging.trustchainApiBaseUrl }),
    );
    expect(mockUseKeyRingCloudSync).toHaveBeenLastCalledWith(
      expect.objectContaining({ apiBaseUrl: staging.cloudSyncApiBaseUrl }),
    );
  });
});
