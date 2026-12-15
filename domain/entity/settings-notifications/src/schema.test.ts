import { mockSettingsNotifications } from "./schema.mock";
import { settingsNotificationsSchema } from "./schema";

describe("settingsNotificationsSchema", () => {
  it("accepts the notification settings of a user", () => {
    const settings = mockSettingsNotifications({ transactionsAlertsCategory: true });

    expect(settingsNotificationsSchema.parse(settings)).toEqual(settings);
  });

  it.each(Object.keys(settingsNotificationsSchema.shape))("rejects a missing %s", field => {
    const settings: Record<string, unknown> = { ...mockSettingsNotifications() };
    delete settings[field];

    expect(settingsNotificationsSchema.safeParse(settings).success).toBe(false);
  });

  it.each(Object.keys(settingsNotificationsSchema.shape))("rejects a non-boolean %s", field => {
    const settings = { ...mockSettingsNotifications(), [field]: "yes" };

    expect(settingsNotificationsSchema.safeParse(settings).success).toBe(false);
  });
});
