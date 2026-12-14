import { act, renderHook } from "@testing-library/react";
import { setOverride } from "@shared/feature-flags";
import { makeFeatureFlagsStore } from "../__tests__/featureFlagsStore";
import { useNewSettingsTrackingValue } from "./useNewSettingsTrackingValue";

describe("useNewSettingsTrackingValue", () => {
  it("sends the flag off with no hidden setting by default", () => {
    const { Wrapper } = makeFeatureFlagsStore();

    const { result } = renderHook(() => useNewSettingsTrackingValue(), { wrapper: Wrapper });

    expect(result.current).toEqual({ enabled: false, params: { hiddenSettings: [] } });
  });

  it("follows a params override dispatched while mounted", () => {
    const { store, Wrapper } = makeFeatureFlagsStore({ enabled: true });
    const { result } = renderHook(() => useNewSettingsTrackingValue(), { wrapper: Wrapper });

    act(() => {
      store.dispatch(
        setOverride({
          key: "newSettings",
          value: {
            enabled: true,
            params: { hideMyLedgerProvider: true, hideMockAppUpdate: false },
          },
        }),
      );
    });

    expect(result.current).toEqual({
      enabled: true,
      params: { hiddenSettings: ["myLedgerProvider"] },
    });
  });

  it("keeps the same object between renders while the flag does not change", () => {
    const { Wrapper } = makeFeatureFlagsStore({ enabled: true });
    const { result, rerender } = renderHook(() => useNewSettingsTrackingValue(), {
      wrapper: Wrapper,
    });
    const firstValue = result.current;

    rerender();

    expect(result.current).toBe(firstValue);
  });
});
