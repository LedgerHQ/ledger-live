import { mockSettingsSecurity } from "./schema.mock";
import { settingsSecuritySchema } from "./schema";

describe("settingsSecuritySchema", () => {
  it("accepts the security settings of a user", () => {
    const settings = mockSettingsSecurity({ hideBalance: true, autoLockTimeout: -1 });

    expect(settingsSecuritySchema.parse(settings)).toEqual(settings);
  });

  it.each(Object.keys(settingsSecuritySchema.shape))("rejects a missing %s", field => {
    const settings: Record<string, unknown> = { ...mockSettingsSecurity() };
    delete settings[field];

    expect(settingsSecuritySchema.safeParse(settings).success).toBe(false);
  });

  it.each(Object.keys(settingsSecuritySchema.shape))("rejects a %s of the wrong type", field => {
    const settings = { ...mockSettingsSecurity(), [field]: "yes" };

    expect(settingsSecuritySchema.safeParse(settings).success).toBe(false);
  });
});
