import { act, renderHook } from "@tests/test-renderer";
import { track } from "@shared/analytics";
import { useAssetAllocationBannerViewModel } from "../useAssetAllocationBannerViewModel";

describe("useAssetAllocationBannerViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("starts with the allocation sheet closed", () => {
    const { result } = renderHook(() => useAssetAllocationBannerViewModel());

    expect(result.current.isAllocationOpen).toBe(false);
  });

  it("opens the allocation sheet and tracks the press", () => {
    const { result } = renderHook(() => useAssetAllocationBannerViewModel());

    act(() => result.current.openAllocation());

    expect(result.current.isAllocationOpen).toBe(true);
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "Detailed Allocation",
      page: "Analytics",
    });
  });

  it("closes the allocation sheet", () => {
    const { result } = renderHook(() => useAssetAllocationBannerViewModel());

    act(() => result.current.openAllocation());
    act(() => result.current.closeAllocation());

    expect(result.current.isAllocationOpen).toBe(false);
  });
});
