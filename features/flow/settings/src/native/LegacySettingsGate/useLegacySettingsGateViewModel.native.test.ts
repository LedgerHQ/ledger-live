import { renderHook } from "@testing-library/react-native";
import { useFeature } from "@features/platform-feature-flags";
import { useLegacySettingsGateViewModel } from "./useLegacySettingsGateViewModel";

jest.mock("@features/platform-feature-flags", () => ({ useFeature: jest.fn() }));

const mockUseFeature = jest.mocked(useFeature);

describe("useLegacySettingsGateViewModel", () => {
  it("reads the newSettings flag", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    renderHook(() => useLegacySettingsGateViewModel("accounts"));

    expect(mockUseFeature).toHaveBeenCalledWith("newSettings");
  });

  it("gives the new destination of the address when the flag is on", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    const { result } = renderHook(() => useLegacySettingsGateViewModel("accounts"));

    expect(result.current.destination).toEqual({ type: "section", section: "assetManagement" });
  });

  it("gives no destination while the flag is off", () => {
    mockUseFeature.mockReturnValue({ enabled: false });

    const { result } = renderHook(() => useLegacySettingsGateViewModel("accounts"));

    expect(result.current.destination).toBeNull();
  });
});
