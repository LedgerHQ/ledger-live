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
  it.each([
    ["the new Settings are on", true, undefined],
    ["the new Settings are off", false, undefined],
    [
      "General is in the stack with its legacy address",
      true,
      stackWithSettings([
        { name: ScreenName.SettingsScreen },
        { name: ScreenName.GeneralSettings },
      ]),
    ],
    [
      "the new General section is in the stack",
      false,
      stackWithSettings([
        { name: ScreenName.SettingsScreen },
        { name: ScreenName.SettingsSection, params: { section: "general" } },
      ]),
    ],
  ])(
    "gives a new route object on every call when %s",
    (_case, isNewSettingsEnabled, parentState) => {
      const { result } = renderGeneralSettingsRoute(isNewSettingsEnabled);

      const first = result.current(parentState);
      const second = result.current(parentState);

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
