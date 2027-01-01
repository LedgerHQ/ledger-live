import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import {
  isZcashShieldedEnabled,
  isZcashShieldedSendEnabled,
  setZcashShieldedEnabled,
  setZcashShieldedSendSupported,
} from "@ledgerhq/live-common/bridge/zcashRouting";
import { useZcashShieldedMirror } from "./useZcashShieldedMirror";

describe("useZcashShieldedMirror", () => {
  afterEach(() => {
    setZcashShieldedEnabled(false);
    setZcashShieldedSendSupported(true);
  });

  it("should enable the shielded mode when the mobile flag is on", () => {
    renderHook(() => useZcashShieldedMirror(), {
      overrideInitialState: withFlagOverrides({ zcashShieldedMobile: { enabled: true } }),
    });

    expect(isZcashShieldedEnabled()).toBe(true);
  });

  it("should keep sends transparent-only when the mobile flag is on", () => {
    renderHook(() => useZcashShieldedMirror(), {
      overrideInitialState: withFlagOverrides({ zcashShieldedMobile: { enabled: true } }),
    });

    expect(isZcashShieldedEnabled()).toBe(true);
    expect(isZcashShieldedSendEnabled()).toBe(false);
  });

  it("should keep the transparent-only mode when the mobile flag is off", () => {
    setZcashShieldedEnabled(true);

    renderHook(() => useZcashShieldedMirror(), {
      overrideInitialState: withFlagOverrides({ zcashShieldedMobile: { enabled: false } }),
    });

    expect(isZcashShieldedEnabled()).toBe(false);
  });

  it("should stay transparent-only when only the desktop flag is on", () => {
    renderHook(() => useZcashShieldedMirror(), {
      overrideInitialState: withFlagOverrides({
        zcashShielded: { enabled: true },
        zcashShieldedMobile: { enabled: false },
      }),
    });

    expect(isZcashShieldedEnabled()).toBe(false);
  });
});
