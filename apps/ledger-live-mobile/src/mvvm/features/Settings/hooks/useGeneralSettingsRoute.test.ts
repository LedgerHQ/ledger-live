import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import { useGeneralSettingsRoute } from "./useGeneralSettingsRoute";

function renderGeneralSettingsRoute(isNewSettingsEnabled: boolean) {
  return renderHook(() => useGeneralSettingsRoute(), {
    overrideInitialState: withFlagOverrides({ newSettings: { enabled: isNewSettingsEnabled } }),
  });
}

describe("useGeneralSettingsRoute", () => {
  it("leads to the new General section when the new Settings are on", () => {
    const { result } = renderGeneralSettingsRoute(true);

    expect(result.current).toEqual({
      screen: ScreenName.SettingsSection,
      params: { section: "general" },
    });
  });

  it("leads to the legacy General screen when the new Settings are off", () => {
    const { result } = renderGeneralSettingsRoute(false);

    expect(result.current).toEqual({ screen: ScreenName.GeneralSettings });
  });
});
