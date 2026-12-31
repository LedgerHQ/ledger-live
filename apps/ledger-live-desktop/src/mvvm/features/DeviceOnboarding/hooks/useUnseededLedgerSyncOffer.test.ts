import React from "react";
import { keyRingTreeSet } from "@domain/entity-key-ring";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import type { LedgerSyncActivationStatus } from "./useLedgerSyncActivation";
import { useUnseededLedgerSyncEligibility } from "./useUnseededLedgerSyncEligibility";
import { useUnseededLedgerSyncOffer } from "./useUnseededLedgerSyncOffer";

const mockStart = jest.fn();
let mockStatus: LedgerSyncActivationStatus = "idle";
const activationRunElement = React.createElement("div", { "data-testid": "activation-run" });
const activation = () => ({
  status: mockStatus,
  start: mockStart,
  activationRun: activationRunElement,
});

type Conditions = {
  deviceOnboardingEnabled?: boolean;
  offerLedgerSync?: boolean;
  walletSyncEnabled?: boolean;
  hasTrustchain?: boolean;
  isSetupDone?: boolean;
  isDeviceConnected?: boolean;
};

const trustchain = mockKeyRingTreeRecord();

function renderOffer({
  deviceOnboardingEnabled = true,
  offerLedgerSync = true,
  walletSyncEnabled = true,
  hasTrustchain = false,
  isSetupDone = true,
  isDeviceConnected = true,
}: Conditions = {}) {
  const initialState = {
    ...withFlagOverrides({
      deviceOnboarding: { enabled: deviceOnboardingEnabled, params: { offerLedgerSync } },
      lldWalletSync: { enabled: walletSyncEnabled },
    }),
    trustchain: { trustchain: hasTrustchain ? trustchain : null, memberCredentials: null },
  };
  return renderHook(
    (props: { isSetupDone: boolean; isDeviceConnected: boolean }) => {
      const { offered } = useUnseededLedgerSyncEligibility(props);
      return useUnseededLedgerSyncOffer({ isOffered: offered, activation: activation() });
    },
    { initialState, initialProps: { isSetupDone, isDeviceConnected } },
  );
}

describe("useUnseededLedgerSyncOffer", () => {
  beforeEach(() => {
    mockStatus = "idle";
    mockStart.mockClear();
  });

  it("opens the offer once the setup is done and the user is eligible", () => {
    const { result } = renderOffer();

    expect(result.current.isOpen).toBe(true);
    expect(result.current.phase).toBe("offer");
  });

  it("waits for the end of the setup", () => {
    const { result, rerender } = renderOffer({ isSetupDone: false });
    expect(result.current.isOpen).toBe(false);

    rerender({ isSetupDone: true, isDeviceConnected: true });

    expect(result.current.isOpen).toBe(true);
  });

  it.each<[string, Conditions]>([
    ["the deviceOnboarding flag is off", { deviceOnboardingEnabled: false }],
    ["the flag does not offer Ledger Sync", { offerLedgerSync: false }],
    ["this install is already synced", { hasTrustchain: true }],
    ["the device is not connected", { isDeviceConnected: false }],
  ])("shows no offer when %s", (_, conditions) => {
    expect(renderOffer(conditions).result.current.isOpen).toBe(false);
  });

  it("does not depend on the Wallet Sync flag", () => {
    expect(renderOffer({ walletSyncEnabled: false }).result.current.isOpen).toBe(true);
  });

  it.each(["onSkip", "onQuit", "onContinue"] as const)(
    "ends the offer on %s and does not bring it back",
    exit => {
      const { result, rerender } = renderOffer();

      act(() => result.current[exit]());
      rerender({ isSetupDone: true, isDeviceConnected: true });

      expect(result.current.isOpen).toBe(false);
    },
  );

  it("does not offer later when the setup was done without the device connected", () => {
    const { result, rerender } = renderOffer({ isDeviceConnected: false });

    rerender({ isSetupDone: true, isDeviceConnected: true });

    expect(result.current.isOpen).toBe(false);
  });

  it("does not offer later when the user was not eligible as the setup was done", () => {
    const { result, rerender } = renderOffer({ hasTrustchain: true });

    rerender({ isSetupDone: true, isDeviceConnected: true });

    expect(result.current.isOpen).toBe(false);
  });

  it("keeps the offer open when the install gets synced by the activation", () => {
    const { result, rerender, store } = renderOffer();
    expect(result.current.isOpen).toBe(true);

    act(() => {
      store.dispatch(keyRingTreeSet(trustchain));
    });
    rerender({ isSetupDone: true, isDeviceConnected: true });

    expect(result.current.isOpen).toBe(true);
  });

  it("runs the activation only while the offer is open", () => {
    const { result } = renderOffer();
    expect(result.current.activationRun).toBe(activationRunElement);

    act(() => result.current.onQuit());

    expect(result.current.activationRun).toBeNull();
  });

  it("keeps the offer open when the device drops after it showed", () => {
    const { result, rerender } = renderOffer();

    rerender({ isSetupDone: true, isDeviceConnected: false });

    expect(result.current.isOpen).toBe(true);
  });

  it("starts the activation on activate", () => {
    const { result } = renderOffer();

    act(() => result.current.onActivate());

    expect(mockStart).toHaveBeenCalledTimes(1);
    expect(result.current.isOpen).toBe(true);
  });

  it.each<[LedgerSyncActivationStatus, string]>([
    ["running", "offer"],
    ["abandoned", "offer"],
    ["synchronizing", "synchronizing"],
    ["success", "success"],
  ])("shows the %s activation as the %s phase", (status, phase) => {
    mockStatus = status;

    expect(renderOffer().result.current.phase).toBe(phase);
  });
});
