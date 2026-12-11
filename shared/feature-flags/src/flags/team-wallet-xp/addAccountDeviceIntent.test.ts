import { FEATURE_FLAGS_DEFAULTS } from "../../constants";
import { FeatureIdSchema } from "../../data/schema";
import { addAccountDeviceIntent } from "./addAccountDeviceIntent";

describe("addAccountDeviceIntent", () => {
  it("should default to disabled with no currency on the list", () => {
    expect(addAccountDeviceIntent.parse(undefined)).toEqual({
      enabled: false,
      params: { enabledCurrencyIds: [] },
    });
  });

  it("should be registered under its id with that default", () => {
    expect(FeatureIdSchema.options).toContain("addAccountDeviceIntent");
    expect(FEATURE_FLAGS_DEFAULTS.addAccountDeviceIntent).toEqual({
      enabled: false,
      params: { enabledCurrencyIds: [] },
    });
  });

  it("should keep the currencies the remote config lists", () => {
    const feature = addAccountDeviceIntent.parse({
      enabled: true,
      params: { enabledCurrencyIds: ["bitcoin"] },
    });

    expect(feature).toEqual({ enabled: true, params: { enabledCurrencyIds: ["bitcoin"] } });
  });

  it("should accept an enabled flag without params", () => {
    expect(addAccountDeviceIntent.parse({ enabled: true })).toEqual({ enabled: true });
  });

  it("should reject a currency list that is not made of strings", () => {
    expect(() =>
      addAccountDeviceIntent.parse({ enabled: true, params: { enabledCurrencyIds: [1] } }),
    ).toThrow(/enabledCurrencyIds/);
  });
});
