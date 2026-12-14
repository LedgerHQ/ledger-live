import { settingsCurrencySchema } from "./schema";
import { mockSettingsCurrency } from "./schema.mock";

describe("settingsCurrency schema", () => {
  it("accepts a fiat ticker and a crypto id", () => {
    expect(settingsCurrencySchema.safeParse({ counterValue: "USD" }).success).toBe(true);
    expect(settingsCurrencySchema.safeParse({ counterValue: "bitcoin" }).success).toBe(true);
  });

  it("rejects a counter value that is not a string", () => {
    expect(settingsCurrencySchema.safeParse({ counterValue: null }).success).toBe(false);
  });

  it("mocks the default counter value", () => {
    expect(mockSettingsCurrency()).toEqual({ counterValue: "USD" });
  });
});
