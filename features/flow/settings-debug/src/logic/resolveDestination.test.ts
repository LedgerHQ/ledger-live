import { resolveDestination } from "./resolveDestination";

describe("resolveDestination", () => {
  it("opens the menu of a section", () => {
    expect(resolveDestination("debugging", "mobile")).toEqual({
      kind: "menu",
      section: "debugging",
    });
  });

  it("follows the redirect of the Devtools section to the DevTools screen on both platforms", () => {
    expect(resolveDestination("devtools", "mobile")).toEqual({
      kind: "screen",
      screen: "devTools",
    });
    expect(resolveDestination("devtools", "desktop")).toEqual({
      kind: "screen",
      screen: "devTools",
    });
  });

  it("opens the mobile Performance menu and its Startup performance entry", () => {
    expect(resolveDestination("performance", "mobile")).toEqual({
      kind: "menu",
      section: "performance",
    });
    expect(resolveDestination("startupPerformance", "mobile")).toEqual({
      kind: "screen",
      screen: "startupPerformance",
    });
  });

  it("opens the screen of an entry available on the platform", () => {
    expect(resolveDestination("logs", "mobile")).toEqual({ kind: "screen", screen: "logs" });
  });

  it("returns nothing for an entry the platform does not have", () => {
    expect(resolveDestination("logs", "desktop")).toBeUndefined();
  });

  it("returns nothing for an unknown node", () => {
    expect(resolveDestination("unknown", "mobile")).toBeUndefined();
  });
});
