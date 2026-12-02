import { DESKTOP_DEBUG_PAGES, getDesktopDebugPage } from "./debugPages";
import { DESKTOP_DEBUG_SCREEN_ROUTES } from "./debugScreenRoutes";

describe("the desktop Debug pages", () => {
  it.each(Object.keys(DESKTOP_DEBUG_PAGES))(
    "serve %s at the address its route points to",
    screen => {
      const route = DESKTOP_DEBUG_SCREEN_ROUTES[screen as keyof typeof DESKTOP_DEBUG_PAGES];

      expect(route).toBe(`/settings/debug/${screen}`);
      expect(getDesktopDebugPage(screen)).toBe(
        DESKTOP_DEBUG_PAGES[screen as keyof typeof DESKTOP_DEBUG_PAGES],
      );
    },
  );

  it("have no page for an address that is a section, a tool without a page or an object property", () => {
    ["", "featuresAndFlows", "logs", "constructor", "toString"].forEach(address =>
      expect(getDesktopDebugPage(address)).toBeUndefined(),
    );
  });
});
