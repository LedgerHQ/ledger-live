import { getSettingsRoute } from "./settingsRoute";

describe("getSettingsRoute", () => {
  it("keeps the legacy Settings while the new ones are off", () => {
    expect(getSettingsRoute("security", false)).toEqual({
      showLegacySettings: true,
      selectedSection: "security",
      standalonePage: null,
      replaceWith: null,
    });
  });

  it("selects General for the bare address", () => {
    expect(getSettingsRoute("", true)).toEqual({
      showLegacySettings: false,
      selectedSection: "general",
      standalonePage: null,
      replaceWith: null,
    });
  });

  it("selects the section given in the address", () => {
    expect(getSettingsRoute("privacy", true).selectedSection).toBe("privacy");
  });

  it("selects General for an unknown section", () => {
    expect(getSettingsRoute("unknown", true)).toEqual({
      showLegacySettings: false,
      selectedSection: "general",
      standalonePage: null,
      replaceWith: null,
    });
  });

  it("shows the Help standalone page while the new Settings are on", () => {
    expect(getSettingsRoute("help", true)).toEqual({
      showLegacySettings: false,
      selectedSection: "general",
      standalonePage: "help",
      replaceWith: null,
    });
  });

  it("keeps the legacy Settings for Help while the new ones are off", () => {
    expect(getSettingsRoute("help", false).showLegacySettings).toBe(true);
  });

  it.each(["experimental", "developer/info-state-qa"])(
    "keeps the legacy Settings for %s, not in the new Settings yet",
    subPath => {
      expect(getSettingsRoute(subPath, true).showLegacySettings).toBe(true);
    },
  );

  it.each(["developer", "developer/"])("shows the Developer section for %s", subPath => {
    expect(getSettingsRoute(subPath, true)).toEqual({
      showLegacySettings: false,
      selectedSection: "developer",
      standalonePage: null,
      replaceWith: null,
    });
  });

  it.each([
    ["display", "general"],
    ["accounts", "assetManagement"],
    ["accounts/hidden-tokens", "assetManagement"],
  ])("selects and replaces the legacy %s address with %s", (subPath, section) => {
    expect(getSettingsRoute(subPath, true)).toEqual({
      showLegacySettings: false,
      selectedSection: section,
      standalonePage: null,
      replaceWith: section,
    });
  });

  it.each(["general", "about", "assetManagement"])(
    "keeps the %s address, already the one of a new section",
    subPath => {
      expect(getSettingsRoute(subPath, true).replaceWith).toBeNull();
    },
  );

  it("keeps a legacy address while the new Settings are off", () => {
    expect(getSettingsRoute("accounts", false).replaceWith).toBeNull();
  });
});
