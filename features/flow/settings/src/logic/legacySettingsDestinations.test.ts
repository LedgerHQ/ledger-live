import { toNewSettingsDestination } from "./legacySettingsDestinations";

describe("toNewSettingsDestination", () => {
  it.each([
    ["general", "general"],
    ["display", "general"],
    ["accounts", "assetManagement"],
    ["about", "about"],
    ["notifications", "notifications"],
  ])("leads the legacy %s address to the %s section", (address, section) => {
    expect(toNewSettingsDestination(address)).toEqual({ type: "section", section });
  });

  it("leads the legacy help address to the Help page", () => {
    expect(toNewSettingsDestination("help")).toEqual({ type: "page", page: "help" });
  });

  it.each(["", "security", "assetManagement", "experimental", "developer", undefined])(
    "has no destination for %s, which is not a legacy address",
    address => {
      expect(toNewSettingsDestination(address)).toBeNull();
    },
  );
});
