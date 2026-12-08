import { DEBUG_SECTIONS, getEntriesOfSection } from "@features/flow-settings-debug";
import { setDrawer } from "~/renderer/drawers/Provider";
import { StyledOnboardingAppInstallDebugScreen } from "~/renderer/screens/settings/sections/Developer/OnboardingAppInstallDebug";
import { isDesktopDebugPage } from "./debugPages";
import {
  DESKTOP_DEBUG_SCREEN_DRAWERS,
  DESKTOP_DEBUG_SCREEN_MODALS,
  DESKTOP_DEBUG_SCREEN_ROUTES,
  getDesktopDebugDrawer,
  getDesktopDebugModal,
  getDesktopDebugRoute,
} from "./debugScreenRoutes";

jest.mock("~/renderer/drawers/Provider", () => ({
  ...jest.requireActual<object>("~/renderer/drawers/Provider"),
  setDrawer: jest.fn(),
}));

const desktopScreens = DEBUG_SECTIONS.flatMap(({ id }) =>
  getEntriesOfSection(id, "desktop").map(entry => entry.id),
);

describe("the desktop Debug screen routes", () => {
  it("send DevTools and its shortcuts to the Debug section, and More configuration to the Developer page", () => {
    expect(DESKTOP_DEBUG_SCREEN_ROUTES).toEqual({
      devTools: "/settings/debug/devTools",
      featureFlags: "/settings/debug/devTools?tool=feature-flags",
      appToggles: "/settings/debug/devTools?tool=app-toggles",
      env: "/settings/debug/devTools?tool=env",
      coinConfig: "/settings/debug/devTools?tool=coin-config",
      moreConfiguration: "/settings/developer",
    });
  });

  it("open the Braze tools modal for Braze content cards instead of a page", () => {
    expect(DESKTOP_DEBUG_SCREEN_MODALS).toEqual({ contentCards: "MODAL_BRAZE_TOOLS" });
    expect(getDesktopDebugModal("contentCards")).toBe("MODAL_BRAZE_TOOLS");
    expect(getDesktopDebugRoute("contentCards")).toBeUndefined();
  });

  it("opens the onboarding apps installer drawer for install set of apps", () => {
    getDesktopDebugDrawer("installSetOfApps")?.();

    expect(jest.mocked(setDrawer)).toHaveBeenCalledWith(
      StyledOnboardingAppInstallDebugScreen,
      {},
      { style: { maxWidth: "640px" }, forceDisableFocusTrap: true },
    );
    expect(getDesktopDebugRoute("installSetOfApps")).toBeUndefined();
    expect(getDesktopDebugModal("installSetOfApps")).toBeUndefined();
  });

  it.each(desktopScreens)(
    "give %s exactly one target among pages, modals, drawers and routes",
    screen => {
      const targets = [
        isDesktopDebugPage(screen),
        screen in DESKTOP_DEBUG_SCREEN_MODALS,
        screen in DESKTOP_DEBUG_SCREEN_DRAWERS,
        screen in DESKTOP_DEBUG_SCREEN_ROUTES,
      ].filter(Boolean);

      expect(targets).toHaveLength(1);
    },
  );

  it("have no route nor modal for a tool that only exists on mobile", () => {
    expect(getDesktopDebugRoute("logs")).toBeUndefined();
    expect(getDesktopDebugModal("logs")).toBeUndefined();
  });
});
