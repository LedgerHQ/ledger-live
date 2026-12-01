import { renderHook } from "@testing-library/react";
import { useFeature } from "@features/platform-feature-flags";
import {
  useSettingsGateViewModel,
  type SettingsGateViewModelParams,
} from "./useSettingsGateViewModel";

jest.mock("@features/platform-feature-flags", () => ({ useFeature: jest.fn() }));

const mockUseFeature = jest.mocked(useFeature);

const renderViewModel = (
  subPath: string,
  params: Partial<Omit<SettingsGateViewModelParams, "subPath">> = {},
) =>
  renderHook(() => useSettingsGateViewModel({ subPath, developerToolsUnlocked: false, ...params }));

describe("useSettingsGateViewModel", () => {
  it("reads the newSettings flag", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    renderViewModel("security");

    expect(mockUseFeature).toHaveBeenCalledWith("newSettings");
  });

  it("opens the section of the address when the flag is on", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    const { result } = renderViewModel("security");

    expect(result.current).toEqual({
      showLegacySettings: false,
      selectedSection: "security",
      standalonePage: null,
    });
  });

  it("opens Help as a standalone page when the flag is on", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    const { result } = renderViewModel("help");

    expect(result.current.showLegacySettings).toBe(false);
    expect(result.current.standalonePage).toBe("help");
  });

  it("keeps the legacy Settings when the flag is off or missing", () => {
    mockUseFeature.mockReturnValue({ enabled: false });
    expect(renderViewModel("").result.current.showLegacySettings).toBe(true);

    mockUseFeature.mockReturnValue(null);
    expect(renderViewModel("").result.current.showLegacySettings).toBe(true);
  });

  it("selects General instead of Debug while the developer tools are locked", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    const { result } = renderViewModel("debug");

    expect(result.current.selectedSection).toBe("general");
  });

  it("asks the app to leave Debug while the developer tools are locked", () => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onUnavailableSection = jest.fn();

    renderViewModel("debug", { onUnavailableSection });

    expect(onUnavailableSection).toHaveBeenCalledTimes(1);
    expect(onUnavailableSection).toHaveBeenCalledWith("general");
  });

  it("selects Debug once the developer tools are unlocked, without asking the app to leave it", () => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onUnavailableSection = jest.fn();

    const { result } = renderViewModel("debug", {
      developerToolsUnlocked: true,
      onUnavailableSection,
    });

    expect(result.current.selectedSection).toBe("debug");
    expect(onUnavailableSection).not.toHaveBeenCalled();
  });

  it("does not ask the app to leave an address of the legacy Settings or a standalone page", () => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onUnavailableSection = jest.fn();

    renderViewModel("developer", { onUnavailableSection });
    renderViewModel("help", { onUnavailableSection });

    expect(onUnavailableSection).not.toHaveBeenCalled();
  });
});
