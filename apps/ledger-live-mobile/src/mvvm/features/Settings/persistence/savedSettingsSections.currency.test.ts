import settingsCurrency, {
  setCounterValue,
  settingsCurrencyInitialState,
} from "@features/platform-settings-currency";
import { savedSectionsState } from "./savedSectionsState";
import {
  composeSavedSettings,
  savedSettingsChanged,
  splitSavedSettings,
} from "./savedSettingsSections";

const stateOf = (currency = settingsCurrencyInitialState) =>
  savedSectionsState({ settingsCurrency: currency });

const restore = (saved: Record<string, unknown>) =>
  splitSavedSettings(saved).sectionActions.reduce(settingsCurrency, settingsCurrencyInitialState);

describe("currency section of the saved settings", () => {
  const picked = settingsCurrency(settingsCurrencyInitialState, setCounterValue("EUR"));

  it("saves the counter value under its legacy key", () => {
    expect(composeSavedSettings(stateOf(picked))).toMatchObject({ counterValue: "EUR" });
  });

  it("saves the default counter value of a user who never picked", () => {
    expect(composeSavedSettings(stateOf())).toMatchObject({ counterValue: "USD" });
  });

  it("keeps the saved fiat ticker and crypto id after an update", () => {
    expect(restore({ counterValue: "GBP" })).toEqual({ counterValue: "GBP" });
    expect(restore({ counterValue: "bitcoin" })).toEqual({ counterValue: "bitcoin" });
  });

  it("keeps the default when nothing is saved or the value has the wrong type", () => {
    expect(restore({})).toEqual(settingsCurrencyInitialState);
    expect(restore({ counterValue: 3 })).toEqual(settingsCurrencyInitialState);
  });

  it("does not leave the counter value in the legacy settings", () => {
    expect(splitSavedSettings({ counterValue: "EUR", developerMode: true }).legacy).toEqual({
      developerMode: true,
    });
  });

  it("reports a change of the counter value", () => {
    const before = stateOf();

    expect(savedSettingsChanged(before, { ...before, settingsCurrency: picked })).toBe(true);
    expect(savedSettingsChanged(before, { ...before })).toBe(false);
  });
});
