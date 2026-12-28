import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import {
  isZcashShieldedEnabled,
  isZcashShieldedSendEnabled,
  setZcashShieldedEnabled,
  setZcashShieldedSendSupported,
} from "@ledgerhq/live-common/bridge/zcashRouting";
import { useZcashShieldedMirror } from "./useZcashShieldedMirror";
import { setZcashShieldedFlagInFirebase } from "./__tests__/zcashShieldedFlagState";

jest.mock("@features/platform-feature-flags", () =>
  require("./__tests__/zcashShieldedFlagState").featureFlagsModuleWithFirebaseValue(),
);

describe("useZcashShieldedMirror", () => {
  beforeEach(() => setZcashShieldedFlagInFirebase(false));

  afterEach(() => {
    setZcashShieldedEnabled(false);
    setZcashShieldedSendSupported(true);
  });

  it("should enable the shielded mode when the mobile flag is on", () => {
    setZcashShieldedFlagInFirebase(true);
    renderHook(() => useZcashShieldedMirror());

    expect(isZcashShieldedEnabled()).toBe(true);
  });

  it("should keep sends transparent-only when the mobile flag is on", () => {
    setZcashShieldedFlagInFirebase(true);
    renderHook(() => useZcashShieldedMirror());

    expect(isZcashShieldedEnabled()).toBe(true);
    expect(isZcashShieldedSendEnabled()).toBe(false);
  });

  it("should keep the transparent-only mode when the mobile flag is off", () => {
    setZcashShieldedEnabled(true);

    setZcashShieldedFlagInFirebase(false);

    renderHook(() => useZcashShieldedMirror());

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

  it("should stay transparent-only when only the debug menu turns the mobile flag on", () => {
    renderHook(() => useZcashShieldedMirror(), {
      overrideInitialState: withFlagOverrides({ zcashShieldedMobile: { enabled: true } }),
    });

    expect(isZcashShieldedEnabled()).toBe(false);
  });
});
