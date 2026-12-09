import { mockSettingsAssetManagement } from "./schema.mock";
import { settingsAssetManagementSchema } from "./schema";

const btcUnit = { name: "bitcoin", code: "BTC", magnitude: 8 };

describe("settingsAssetManagementSchema", () => {
  it("accepts the asset management settings of a user", () => {
    const settings = mockSettingsAssetManagement({
      hideEmptyTokenAccounts: true,
      blacklistedTokenIds: ["token/a"],
      currenciesSettings: { BTC: { confirmationsNb: 3, unit: btcUnit } },
    });

    expect(settingsAssetManagementSchema.parse(settings)).toEqual(settings);
  });

  it("accepts a ticker saved with a single value", () => {
    const settings = mockSettingsAssetManagement({
      currenciesSettings: { ETH: { confirmationsNb: 5 } },
    });

    expect(settingsAssetManagementSchema.safeParse(settings).success).toBe(true);
  });

  it.each(Object.keys(settingsAssetManagementSchema.shape))("rejects a missing %s", field => {
    const settings: Record<string, unknown> = { ...mockSettingsAssetManagement() };
    delete settings[field];

    expect(settingsAssetManagementSchema.safeParse(settings).success).toBe(false);
  });

  it.each(Object.keys(settingsAssetManagementSchema.shape))(
    "rejects a %s of the wrong type",
    field => {
      const settings = { ...mockSettingsAssetManagement(), [field]: 42 };

      expect(settingsAssetManagementSchema.safeParse(settings).success).toBe(false);
    },
  );
});
