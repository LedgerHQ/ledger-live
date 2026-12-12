import { renderHook } from "tests/testSetup";
import { useKeyRingClient } from "../hooks/useKeyRingClient";
import { useLedgerSyncInfo } from "../hooks/useLedgerSyncInfo";
import { useCloudSyncSDK } from "../hooks/useWatchWalletSync";
import { storeWithBackends } from "./storeWithBackends";

const mockCreateKeyRingClient = jest.fn();
const mockUseKeyRingCloudSync = jest.fn();
const mockRegisterRotationReencryption = jest.fn();
const mockUseCloudSyncServiceStatus = jest.fn();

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
  registerRotationReencryption: (client: unknown, config: unknown) => {
    mockRegisterRotationReencryption(client, config);
  },
  useCloudSyncServiceStatus: (cloudSyncApiBaseUrl: string) => {
    mockUseCloudSyncServiceStatus(cloudSyncApiBaseUrl);
    return { error: null, isLoading: false, isError: false };
  },
}));
jest.mock("../hooks/useInstanceName", () => ({ useInstanceName: () => "Desktop instance" }));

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

describe("Ledger Sync backends of the app config", () => {
  beforeEach(() => {
    mockCreateKeyRingClient.mockClear();
    mockUseKeyRingCloudSync.mockClear();
    mockRegisterRotationReencryption.mockClear();
    mockUseCloudSyncServiceStatus.mockClear();
  });

  it.each(["prod", "staging"] as const)(
    "should point the client, the re-encryption, the watcher and the status at the %s backends",
    option => {
      const { keyRingApiBaseUrl, cloudSyncApiBaseUrl } = BACKENDS[option];

      renderHook(
        () => ({
          client: useKeyRingClient(),
          cloudSync: useCloudSyncSDK(),
          info: useLedgerSyncInfo(),
        }),
        { store: storeWithBackends(option) },
      );

      expect(mockCreateKeyRingClient).toHaveBeenLastCalledWith(
        expect.objectContaining({ apiBaseUrl: keyRingApiBaseUrl }),
      );
      expect(mockRegisterRotationReencryption).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ cloudSyncApiBaseUrl }),
      );
      expect(mockUseKeyRingCloudSync).toHaveBeenLastCalledWith(
        expect.objectContaining({ apiBaseUrl: cloudSyncApiBaseUrl }),
      );
      expect(mockUseCloudSyncServiceStatus).toHaveBeenLastCalledWith(cloudSyncApiBaseUrl);
    },
  );

  it("should rebuild the client on the other backends of another session", () => {
    const { result: prod } = renderHook(() => useKeyRingClient(), {
      store: storeWithBackends("prod"),
    });
    const { result: staging } = renderHook(() => useKeyRingClient(), {
      store: storeWithBackends("staging"),
    });

    expect(staging.current).not.toBe(prod.current);
  });
});
