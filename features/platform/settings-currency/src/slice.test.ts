import reducer, {
  DEFAULT_COUNTERVALUE_TICKER,
  restoreSettingsCurrency,
  selectCounterValue,
  setCounterValue,
  settingsCurrencyInitialState,
} from "./slice";
import { mockSettingsCurrencySliceState } from "./slice.mock";

describe("settingsCurrency slice", () => {
  it("starts on the default counter value", () => {
    expect(reducer(undefined, { type: "@@init" })).toEqual({
      counterValue: DEFAULT_COUNTERVALUE_TICKER,
    });
  });

  it("sets the counter value", () => {
    expect(reducer(undefined, setCounterValue("EUR"))).toEqual({ counterValue: "EUR" });
  });

  it("restores a saved counter value", () => {
    expect(
      reducer(settingsCurrencyInitialState, restoreSettingsCurrency({ counterValue: "bitcoin" })),
    ).toEqual({ counterValue: "bitcoin" });
  });

  it("keeps the current value when a restore carries none", () => {
    expect(reducer({ counterValue: "EUR" }, restoreSettingsCurrency({}))).toEqual({
      counterValue: "EUR",
    });
  });

  it("selects the counter value from the mounted slice", () => {
    expect(selectCounterValue(mockSettingsCurrencySliceState({ counterValue: "GBP" }))).toBe("GBP");
  });
});
