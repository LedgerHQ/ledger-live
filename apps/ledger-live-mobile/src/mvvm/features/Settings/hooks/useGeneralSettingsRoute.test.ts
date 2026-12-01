import type { PartialState, NavigationState } from "@react-navigation/native";
import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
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

function stackWithSettings(
  settingsRoutes: PartialState<NavigationState>["routes"],
): PartialState<NavigationState> {
  return {
    routes: [
      { name: NavigatorName.Main },
      { name: NavigatorName.Settings, state: { routes: settingsRoutes } },
      { name: NavigatorName.WalletSync },
    ],
  };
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

  it("goes back to the General screen opened by its legacy address", () => {
    const { result } = renderGeneralSettingsRoute(true);
    const parentState = stackWithSettings([
      { name: ScreenName.SettingsScreen },
      { name: ScreenName.GeneralSettings },
    ]);

    expect(result.current(parentState)).toEqual(LEGACY_GENERAL_ROUTE);
  });

  it("goes back to the new General section opened from the new home", () => {
    const { result } = renderGeneralSettingsRoute(false);
    const parentState = stackWithSettings([
      { name: ScreenName.SettingsScreen },
      { name: ScreenName.SettingsSection, params: { section: "general" } },
    ]);

    expect(result.current(parentState)).toEqual(NEW_GENERAL_ROUTE);
  });

  it("does not take another section for General", () => {
    const { result } = renderGeneralSettingsRoute(false);
    const parentState = stackWithSettings([
      { name: ScreenName.SettingsScreen },
      { name: ScreenName.SettingsSection, params: { section: "security" } },
    ]);

    expect(result.current(parentState)).toEqual(LEGACY_GENERAL_ROUTE);
  });
});
