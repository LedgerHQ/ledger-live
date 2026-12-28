import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useZcashShieldedMobileEnabled } from "../useZcashShieldedMobileEnabled";
import { setZcashShieldedFlagInFirebase } from "./zcashShieldedFlagState";

jest.mock("@features/platform-feature-flags", () =>
  require("./zcashShieldedFlagState").featureFlagsModuleWithFirebaseValue(),
);

describe("useZcashShieldedMobileEnabled", () => {
  beforeEach(() => setZcashShieldedFlagInFirebase(false));

  it("is on when Firebase turns the flag on", () => {
    setZcashShieldedFlagInFirebase(true);
    const { result } = renderHook(() => useZcashShieldedMobileEnabled());

    expect(result.current).toBe(true);
  });

  it("is off when Firebase leaves the flag off", () => {
    setZcashShieldedFlagInFirebase(false);
    const { result } = renderHook(() => useZcashShieldedMobileEnabled());

    expect(result.current).toBe(false);
  });

  it("stays off when the debug menu turns the flag on", () => {
    const { result } = renderHook(() => useZcashShieldedMobileEnabled(), {
      overrideInitialState: withFlagOverrides({ zcashShieldedMobile: { enabled: true } }),
    });

    expect(result.current).toBe(false);
  });
});
