import { createFakeHelpPort, createFakeMobileHelpPort } from "../__tests__/fakeHelpPort";
import { SHARED_HELP_ITEM_IDS } from "./helpItems";
import {
  getHelpConfirmationEvent,
  getHelpConfirmationScreen,
  getHelpItemEvent,
  getHelpTrackingScheme,
  HELP_SCREENS,
} from "./helpTracking";

describe("getHelpTrackingScheme", () => {
  it("keeps the legacy events on desktop", () => {
    expect(getHelpTrackingScheme(createFakeHelpPort())).toBe("desktop");
  });

  it("follows the port on mobile", () => {
    expect(getHelpTrackingScheme(createFakeMobileHelpPort())).toBe("myWallet");
    expect(getHelpTrackingScheme(createFakeMobileHelpPort({ usesTrackingPlan: true }))).toBe(
      "trackingPlan",
    );
  });
});

describe("getHelpItemEvent", () => {
  it.each([
    ["clearCache", "ClearCacheIntent"],
    ["viewUserData", "View user data"],
    ["resetApp", "HardResetIntent"],
    ["launchOnboarding", "Launch Onboarding from Settings"],
  ] as const)("sends the legacy desktop event of %s", (id, event) => {
    expect(getHelpItemEvent(id, "desktop")).toEqual({ event });
  });

  it("sends nothing for the desktop links", () => {
    expect(getHelpItemEvent("support", "desktop")).toBeNull();
  });

  it.each([
    ["support", "LedgerSupport"],
    ["academy", "LedgerAcademy"],
    ["saveLogs", "SaveLogs"],
    ["status", "LedgerStatus"],
    ["clearCache", "ClearCache"],
  ] as const)("sends the My Wallet Help button of %s", (id, button) => {
    expect(getHelpItemEvent(id, "myWallet")).toEqual({
      event: "button_clicked",
      properties: { button, page: "Help" },
    });
  });

  it.each([
    ["support", "ledger support"],
    ["academy", "ledger academy"],
    ["saveLogs", "save logs"],
    ["status", "ledger status"],
    ["clearCache", "clear cache"],
    ["viewUserData", "view user data"],
    ["resetApp", "reset ledger wallet"],
  ] as const)("sends the tracking plan button of %s", (id, button) => {
    expect(getHelpItemEvent(id, "trackingPlan")).toEqual({
      event: "button_clicked",
      properties: { button, page: "Page Settings Help" },
    });
  });

  it("sends an event for every mobile row", () => {
    expect(SHARED_HELP_ITEM_IDS.every(id => getHelpItemEvent(id, "myWallet"))).toBe(true);
    expect(SHARED_HELP_ITEM_IDS.every(id => getHelpItemEvent(id, "trackingPlan"))).toBe(true);
  });
});

describe("screens", () => {
  it("tracks the Help screen of each scheme", () => {
    expect(HELP_SCREENS.desktop).toEqual({ category: "Settings", name: "Help" });
    expect(HELP_SCREENS.myWallet).toEqual({ category: "My Wallet", name: "Help" });
    expect(HELP_SCREENS.trackingPlan).toEqual({ category: "Settings", name: "Help" });
  });

  it("tracks the confirmation modals on desktop and in the tracking plan", () => {
    expect(getHelpConfirmationScreen("clearCache", "desktop")).toBe("CleanCache");
    expect(getHelpConfirmationScreen("resetApp", "desktop")).toBe("HardReset");
    expect(getHelpConfirmationScreen("clearCache", "trackingPlan")).toBe("Clear Cache");
    expect(getHelpConfirmationScreen("resetApp", "trackingPlan")).toBe("Reset Ledger Wallet");
    expect(getHelpConfirmationScreen("clearCache", "myWallet")).toBeNull();
  });
});

describe("getHelpConfirmationEvent", () => {
  it.each([
    ["clearCache", "confirm", "confirm clear cache", "Modal Clear Cache"],
    ["clearCache", "cancel", "cancel clear cache", "Modal Clear Cache"],
    ["resetApp", "confirm", "confirm reset", "Modal Reset Ledger Wallet"],
    ["resetApp", "cancel", "cancel reset", "Modal Reset Ledger Wallet"],
  ] as const)("sends the %s %s button of the tracking plan", (id, choice, button, page) => {
    expect(getHelpConfirmationEvent(id, choice, "trackingPlan")).toEqual({
      event: "button_clicked",
      properties: { button, page },
    });
  });

  it.each(["desktop", "myWallet"] as const)("sends nothing for the %s scheme", scheme => {
    expect(getHelpConfirmationEvent("clearCache", "confirm", scheme)).toBeNull();
  });
});
