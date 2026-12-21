import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import {
  isZcashShieldedEnabled,
  setZcashShieldedEnabled,
} from "@ledgerhq/live-common/bridge/zcashRouting";
import { useZcashShieldedMirror } from "./useZcashShieldedMirror";

describe("useZcashShieldedMirror", () => {
  afterEach(() => {
    setZcashShieldedEnabled(false);
  });

  it("enables the shielded mode when the mobile flag is on", () => {
    renderHook(() => useZcashShieldedMirror(), {
      overrideInitialState: withFlagOverrides({ zcashShieldedMobile: { enabled: true } }),
    });

    expect(isZcashShieldedEnabled()).toBe(true);
  });

  it("keeps the transparent-only mode when the mobile flag is off", () => {
    setZcashShieldedEnabled(true);

    renderHook(() => useZcashShieldedMirror(), {
      overrideInitialState: withFlagOverrides({ zcashShieldedMobile: { enabled: false } }),
    });

    expect(isZcashShieldedEnabled()).toBe(false);
  });

  it("ignores the desktop flag", () => {
    renderHook(() => useZcashShieldedMirror(), {
      overrideInitialState: withFlagOverrides({
        zcashShielded: { enabled: true },
        zcashShieldedMobile: { enabled: false },
      }),
    });

    expect(isZcashShieldedEnabled()).toBe(false);
  });
});
