import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import useAnalyticsMainViewModel from "../useAnalyticsMainViewModel";

describe("useAnalyticsMainViewModel", () => {
  it.each([true, false])("should follow the accountDetail flag (%s)", enabled => {
    const { result } = renderHook(() => useAnalyticsMainViewModel(), {
      overrideInitialState: withFlagOverrides({ accountDetail: { enabled } }),
    });
    expect(result.current.isAccountAnalyticsEnabled).toBe(enabled);
  });

  it.each([true, false])("should follow the lwmAssetAllocationRevamp flag (%s)", enabled => {
    const { result } = renderHook(() => useAnalyticsMainViewModel(), {
      overrideInitialState: withFlagOverrides({ lwmAssetAllocationRevamp: { enabled } }),
    });
    expect(result.current.isAssetAllocationRevampEnabled).toBe(enabled);
  });

  it("should keep the legacy asset allocation when the flag is not set", () => {
    const { result } = renderHook(() => useAnalyticsMainViewModel());
    expect(result.current.isAssetAllocationRevampEnabled).toBe(false);
  });
});
