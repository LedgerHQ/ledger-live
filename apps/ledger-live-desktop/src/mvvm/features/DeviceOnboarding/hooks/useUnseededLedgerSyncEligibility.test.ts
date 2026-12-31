import { keyRingTreeSet } from "@domain/entity-key-ring";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { useUnseededLedgerSyncEligibility } from "./useUnseededLedgerSyncEligibility";

const flags = withFlagOverrides({
  deviceOnboarding: { enabled: true, params: { offerLedgerSync: true } },
});

function render(initialProps = { isSetupDone: false, isDeviceConnected: true }) {
  return renderHook((props: typeof initialProps) => useUnseededLedgerSyncEligibility(props), {
    initialState: flags,
    initialProps,
  });
}

describe("useUnseededLedgerSyncEligibility", () => {
  it("can be eligible before the offer is shown", () => {
    expect(render().result.current).toEqual({ eligible: true, offered: false });
  });

  it("keeps a yes after Ledger Sync is activated", () => {
    const { result, rerender, store } = render();
    rerender({ isSetupDone: true, isDeviceConnected: true });

    act(() => {
      store.dispatch(keyRingTreeSet(mockKeyRingTreeRecord()));
    });

    expect(result.current).toEqual({ eligible: true, offered: true });
  });

  it("answers no when the device is disconnected as the setup ends", () => {
    const { result, rerender } = render();
    rerender({ isSetupDone: true, isDeviceConnected: false });

    rerender({ isSetupDone: true, isDeviceConnected: true });
    expect(result.current).toEqual({ eligible: false, offered: false });
  });
});
