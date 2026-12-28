import { renderHook, withFlagOverrides } from "tests/testSetup";
import { useOfferSync } from "./useOfferSync";

const trustchain = {
  rootId: "rootId",
  applicationPath: "applicationPath",
  walletSyncEncryptionKey: "walletSyncEncryptionKey",
};

type Conditions = {
  deviceOnboardingEnabled?: boolean;
  offerLedgerSync?: boolean;
  walletSyncEnabled?: boolean;
  hasTrustchain?: boolean;
};

function offerSyncWith(
  {
    deviceOnboardingEnabled = true,
    offerLedgerSync = true,
    walletSyncEnabled = true,
    hasTrustchain = false,
  }: Conditions = {},
  options?: Parameters<typeof useOfferSync>[0],
) {
  const initialState = {
    ...withFlagOverrides({
      deviceOnboarding: {
        enabled: deviceOnboardingEnabled,
        params: { offerLedgerSync },
      },
      lldWalletSync: { enabled: walletSyncEnabled },
    }),
    trustchain: { trustchain: hasTrustchain ? trustchain : null, memberCredentials: null },
  };
  return renderHook(() => useOfferSync(options), { initialState }).result.current;
}

describe("useOfferSync", () => {
  it("offers sync when every condition holds", () => {
    expect(offerSyncWith()).toBe(true);
  });

  it("stays off when the deviceOnboarding flag is off", () => {
    expect(offerSyncWith({ deviceOnboardingEnabled: false })).toBe(false);
  });

  it("stays off when the flag does not offer Ledger Sync", () => {
    expect(offerSyncWith({ offerLedgerSync: false })).toBe(false);
  });

  it("stays off when Wallet Sync is off", () => {
    expect(offerSyncWith({ walletSyncEnabled: false })).toBe(false);
  });

  it("stays off when this install is already synced", () => {
    expect(offerSyncWith({ hasTrustchain: true })).toBe(false);
  });

  it("ignores the Wallet Sync flag when it is not required", () => {
    expect(offerSyncWith({ walletSyncEnabled: false }, { requiresWalletSync: false })).toBe(true);
  });

  it("stays off when already synced, even if Wallet Sync is not required", () => {
    expect(offerSyncWith({ hasTrustchain: true }, { requiresWalletSync: false })).toBe(false);
  });
});
