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
) => renderHook(() => useSettingsGateViewModel({ subPath, developerMode: false, ...params }));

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
      replaceWith: null,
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

  it("selects General instead of Debug outside developer mode", () => {
    mockUseFeature.mockReturnValue({ enabled: true });

    const { result } = renderViewModel("debug");

    expect(result.current.selectedSection).toBe("general");
  });

  it("asks the app to replace the Debug address with General outside developer mode", () => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onReplaceSection = jest.fn();

    renderViewModel("debug", { onReplaceSection });

    expect(onReplaceSection).toHaveBeenCalledTimes(1);
    expect(onReplaceSection).toHaveBeenCalledWith("general");
  });

  it("selects Debug in developer mode, without asking the app to leave it", () => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onReplaceSection = jest.fn();

    const { result } = renderViewModel("debug", { developerMode: true, onReplaceSection });

    expect(result.current.selectedSection).toBe("debug");
    expect(onReplaceSection).not.toHaveBeenCalled();
  });

  it("does not ask the app to leave an address of the legacy Settings or a standalone page", () => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onReplaceSection = jest.fn();

    renderViewModel("developer/info-state-qa", { onReplaceSection });
    renderViewModel("help", { onReplaceSection });

    expect(onReplaceSection).not.toHaveBeenCalled();
  });

  it("asks the app to replace a legacy address with the one of its new section", () => {
    mockUseFeature.mockReturnValue({ enabled: true });
    const onReplaceSection = jest.fn();

    const { result } = renderViewModel("accounts", { onReplaceSection });

    expect(result.current.selectedSection).toBe("assetManagement");
    expect(onReplaceSection).toHaveBeenCalledTimes(1);
    expect(onReplaceSection).toHaveBeenCalledWith("assetManagement");
  });

  it("does not ask the app to replace a legacy address while the flag is off", () => {
    mockUseFeature.mockReturnValue({ enabled: false });
    const onReplaceSection = jest.fn();

    renderViewModel("accounts", { onReplaceSection });

    expect(onReplaceSection).not.toHaveBeenCalled();
  });
});
