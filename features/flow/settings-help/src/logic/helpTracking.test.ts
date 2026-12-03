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
  it("sends the tracking plan events on desktop", () => {
    expect(getHelpTrackingScheme(createFakeHelpPort())).toBe("settings");
  });

  it("follows the port on mobile", () => {
    expect(getHelpTrackingScheme(createFakeMobileHelpPort())).toBe("myWallet");
    expect(getHelpTrackingScheme(createFakeMobileHelpPort({ isNewSettings: true }))).toBe(
      "settings",
    );
  });
});

describe("getHelpItemEvent", () => {
  it("keeps the launch onboarding event, which the tracking plan does not replace", () => {
    expect(getHelpItemEvent("launchOnboarding", "settings")).toEqual({
      event: "Launch Onboarding from Settings",
    });
  });

  it("leaves the repair device slot to the app", () => {
    expect(getHelpItemEvent("repairDevice", "settings")).toBeNull();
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
    expect(getHelpItemEvent(id, "settings")).toEqual({
      event: "button_clicked",
      properties: { button, page: "Page Settings Help" },
    });
  });

  it("sends an event for every mobile row", () => {
    expect(SHARED_HELP_ITEM_IDS.every(id => getHelpItemEvent(id, "myWallet"))).toBe(true);
    expect(SHARED_HELP_ITEM_IDS.every(id => getHelpItemEvent(id, "settings"))).toBe(true);
  });
});

describe("screens", () => {
  it("tracks the Help screen of each scheme", () => {
    expect(HELP_SCREENS.myWallet).toEqual({ category: "My Wallet", name: "Help" });
    expect(HELP_SCREENS.settings).toEqual({ category: "Settings", name: "Help" });
  });

  it("tracks the confirmation modals of the tracking plan only", () => {
    expect(getHelpConfirmationScreen("clearCache", "settings")).toBe("Clear Cache");
    expect(getHelpConfirmationScreen("resetApp", "settings")).toBe("Reset Ledger Wallet");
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
    expect(getHelpConfirmationEvent(id, choice, "settings")).toEqual({
      event: "button_clicked",
      properties: { button, page },
    });
  });

  it("sends nothing for My Wallet Help", () => {
    expect(getHelpConfirmationEvent("clearCache", "confirm", "myWallet")).toBeNull();
  });
});
