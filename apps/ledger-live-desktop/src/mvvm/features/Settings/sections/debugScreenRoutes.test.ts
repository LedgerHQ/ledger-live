import { DEBUG_SECTIONS, getEntriesOfSection } from "@features/flow-settings-debug";
import { isDesktopDebugPage } from "./debugPages";
import {
  DESKTOP_DEBUG_SCREEN_MODALS,
  DESKTOP_DEBUG_SCREEN_ROUTES,
  getDesktopDebugModal,
  getDesktopDebugRoute,
} from "./debugScreenRoutes";

const desktopScreens = DEBUG_SECTIONS.flatMap(({ id }) =>
  getEntriesOfSection(id, "desktop").map(entry => entry.id),
);

describe("the desktop Debug screen routes", () => {
  it("send the tools that leave the Debug section to their page", () => {
    expect(DESKTOP_DEBUG_SCREEN_ROUTES).toEqual({
      devTools: "/devtools",
      featureFlags: "/devtools?tool=feature-flags",
      env: "/devtools?tool=env",
      coinConfig: "/devtools?tool=coin-config",
      customLockScreen: "/settings/developer/custom-lock-screen-qa",
      osUpdates: "/settings/developer/os-updates-qa",
      moreConfiguration: "/settings/developer",
      mockAccounts: "/settings/developer/mock-accounts-qa",
    });
  });

  it("open the Braze tools modal for Braze content cards instead of a page", () => {
    expect(DESKTOP_DEBUG_SCREEN_MODALS).toEqual({ contentCards: "MODAL_BRAZE_TOOLS" });
    expect(getDesktopDebugModal("contentCards")).toBe("MODAL_BRAZE_TOOLS");
    expect(getDesktopDebugRoute("contentCards")).toBeUndefined();
  });

  it.each(desktopScreens)("give %s exactly one target among pages, modals and routes", screen => {
    const targets = [
      isDesktopDebugPage(screen),
      screen in DESKTOP_DEBUG_SCREEN_MODALS,
      screen in DESKTOP_DEBUG_SCREEN_ROUTES,
    ].filter(Boolean);

    expect(targets).toHaveLength(1);
  });

  it("have no route nor modal for a tool that only exists on mobile", () => {
    expect(getDesktopDebugRoute("logs")).toBeUndefined();
    expect(getDesktopDebugModal("logs")).toBeUndefined();
  });
});
