import {
  SETTINGS_SECURITY_SAVED_KEYS,
  settingsSecurityFromSaved,
  settingsSecuritySavedKeys,
  settingsSecurityToSaved,
} from "./saved";
import { mockSettingsSecurity } from "./schema.mock";

describe("saved security settings", () => {
  it("keeps the saved key names of the legacy settings", () => {
    expect(SETTINGS_SECURITY_SAVED_KEYS).toEqual({
      hideBalance: "discreetMode",
      mevProtection: "mevProtection",
      autoLockTimeout: "autoLockTimeout",
    });
  });

  it("saves the fields it is given under their saved keys", () => {
    const state = mockSettingsSecurity({ hideBalance: true, mevProtection: false });

    expect(settingsSecurityToSaved(state, ["hideBalance", "mevProtection"])).toEqual({
      discreetMode: true,
      mevProtection: false,
    });
    expect(settingsSecuritySavedKeys(["hideBalance", "mevProtection"])).toEqual([
      "discreetMode",
      "mevProtection",
    ]);
  });

  it("restores what it saved", () => {
    const state = mockSettingsSecurity({
      hideBalance: true,
      mevProtection: false,
      autoLockTimeout: -1,
    });
    const fields = ["hideBalance", "mevProtection", "autoLockTimeout"] as const;

    expect(settingsSecurityFromSaved(settingsSecurityToSaved(state, fields))).toEqual(state);
  });

  it("restores only the keys it knows and ignores a value of the wrong type", () => {
    expect(
      settingsSecurityFromSaved({ discreetMode: "yes", mevProtection: false, theme: "dark" }),
    ).toEqual({ mevProtection: false });
  });

  it("restores nothing from an empty blob", () => {
    expect(settingsSecurityFromSaved({})).toEqual({});
  });
});
