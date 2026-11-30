import { toNewSettingsSection } from "./legacySettingsDestinations";

describe("toNewSettingsSection", () => {
  it.each([
    ["general", "general"],
    ["display", "general"],
    ["accounts", "assetManagement"],
    ["about", "about"],
    ["notifications", "notifications"],
  ])("leads the legacy %s address to %s", (address, section) => {
    expect(toNewSettingsSection(address)).toBe(section);
  });

  it.each(["", "security", "assetManagement", "help", "experimental", "developer", undefined])(
    "has no destination for %s, which is not a legacy address",
    address => {
      expect(toNewSettingsSection(address)).toBeNull();
    },
  );
});
