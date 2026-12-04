import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import { useGeneralSettingsRoute } from "./useGeneralSettingsRoute";

const NEW_GENERAL_ROUTE = {
  screen: ScreenName.SettingsSection,
  params: { section: "general" },
  pop: true,
};
const LEGACY_GENERAL_ROUTE = { screen: ScreenName.GeneralSettings, pop: true };

function renderGeneralSettingsRoute(isNewSettingsEnabled: boolean) {
  return renderHook(() => useGeneralSettingsRoute(), {
    overrideInitialState: withFlagOverrides({ newSettings: { enabled: isNewSettingsEnabled } }),
  });
}

describe("useGeneralSettingsRoute", () => {
  it("leads to the new General section when the new Settings are on", () => {
    const { result } = renderGeneralSettingsRoute(true);

    expect(result.current()).toEqual(NEW_GENERAL_ROUTE);
  });

  it("leads to the legacy General screen when the new Settings are off", () => {
    const { result } = renderGeneralSettingsRoute(false);

    expect(result.current()).toEqual(LEGACY_GENERAL_ROUTE);
  });

  it.each([true, false])(
    "gives a new route object on every call when the new Settings are on: %s",
    isNewSettingsEnabled => {
      const { result } = renderGeneralSettingsRoute(isNewSettingsEnabled);

      const first = result.current();
      const second = result.current();

      expect(second).toEqual(first);
      expect(second).not.toBe(first);
    },
  );

  it("gives new nested params on every call for the new General section", () => {
    const { result } = renderGeneralSettingsRoute(true);

    const first = result.current();
    const second = result.current();

    expect(Reflect.get(second, "params")).not.toBe(Reflect.get(first, "params"));
  });
});
