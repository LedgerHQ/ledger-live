import { renderHook, withFlagOverrides } from "tests/testSetup";
import {
  useDeviceIntentExchangeAssignment,
  useDeviceIntentExchangeEnabled,
} from "./useDeviceIntentExchangeEnabled";

describe("desktop device intent exchange", () => {
  it("should default to control even when signing and mobile exchange are enabled", () => {
    const { result } = renderHook(() => useDeviceIntentExchangeAssignment("swap-live-app"), {
      initialState: withFlagOverrides({
        lldWalletApiDeviceIntentSign: { enabled: true, params: { enabledManifestIds: ["*"] } },
        llmWalletApiDeviceIntentExchange: { enabled: true, params: { enabledManifestIds: ["*"] } },
      }),
    });

    expect(result.current).toEqual({ enabled: false, variantId: "control", active: false });
  });

  it.each([
    { enabled: false, enabledManifestIds: ["*"], active: false },
    { enabled: true, enabledManifestIds: [], active: false },
    { enabled: true, enabledManifestIds: ["swap-live-app-stg"], active: false },
    { enabled: true, enabledManifestIds: ["sell", "swap-live-app"], active: true },
    { enabled: true, enabledManifestIds: ["*"], active: true },
  ])(
    "should be active=$active when enabled=$enabled and the allowlist is $enabledManifestIds",
    ({ enabled, enabledManifestIds, active }) => {
      const { result } = renderHook(
        () => ({
          assignment: useDeviceIntentExchangeAssignment("swap-live-app"),
          useDeviceIntent: useDeviceIntentExchangeEnabled("swap-live-app"),
        }),
        {
          initialState: withFlagOverrides({
            lldWalletApiDeviceIntentExchange: {
              enabled,
              params: { variantId: "variant_a", enabledManifestIds },
            },
          }),
        },
      );

      expect(result.current.assignment).toEqual({ enabled, variantId: "variant_a", active });
      expect(result.current.useDeviceIntent).toBe(active);
    },
  );
});
