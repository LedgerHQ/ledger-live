import { FEATURE_FLAGS_DEFAULTS } from "../../constants";
import { FeatureIdSchema } from "../../data/schema";
import { addAccountDeviceIntent } from "./addAccountDeviceIntent";

describe("addAccountDeviceIntent", () => {
  it("should default to disabled with no currency excluded", () => {
    expect(addAccountDeviceIntent.parse(undefined)).toEqual({
      enabled: false,
      params: { excludedCurrencyIds: [] },
    });
  });

  it("should be registered under its id with that default", () => {
    expect(FeatureIdSchema.options).toContain("addAccountDeviceIntent");
    expect(FEATURE_FLAGS_DEFAULTS.addAccountDeviceIntent).toEqual({
      enabled: false,
      params: { excludedCurrencyIds: [] },
    });
  });

  it("should keep the currencies the remote config excludes", () => {
    const feature = addAccountDeviceIntent.parse({
      enabled: true,
      params: { excludedCurrencyIds: ["bitcoin"] },
    });

    expect(feature).toEqual({ enabled: true, params: { excludedCurrencyIds: ["bitcoin"] } });
  });

  it("should accept an enabled flag without params", () => {
    expect(addAccountDeviceIntent.parse({ enabled: true })).toEqual({ enabled: true });
  });

  it("should reject an exclusion list that is not made of strings", () => {
    expect(() =>
      addAccountDeviceIntent.parse({ enabled: true, params: { excludedCurrencyIds: [1] } }),
    ).toThrow(/excludedCurrencyIds/);
  });
});
