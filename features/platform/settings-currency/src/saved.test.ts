import {
  settingsCurrencyFromSaved,
  settingsCurrencySavedKeys,
  settingsCurrencyToSaved,
} from "./saved";

describe("settingsCurrency saved settings", () => {
  it("saves the counter value under its legacy key", () => {
    expect(settingsCurrencySavedKeys()).toEqual(["counterValue"]);
    expect(settingsCurrencyToSaved({ counterValue: "EUR" })).toEqual({ counterValue: "EUR" });
  });

  it("reads a saved counter value", () => {
    expect(settingsCurrencyFromSaved({ counterValue: "bitcoin" })).toEqual({
      counterValue: "bitcoin",
    });
  });

  it("ignores a value of the wrong type or a missing one", () => {
    expect(settingsCurrencyFromSaved({ counterValue: 3 })).toEqual({});
    expect(settingsCurrencyFromSaved({})).toEqual({});
  });
});
