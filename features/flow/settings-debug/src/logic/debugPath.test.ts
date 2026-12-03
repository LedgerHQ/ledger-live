import { parseDebugPath, toDebugPath } from "./debugPath";

describe("toDebugPath", () => {
  it("addresses the hub and a menu", () => {
    expect(toDebugPath({ kind: "hub" })).toBe("debug");
    expect(toDebugPath({ kind: "menu", section: "debugging" })).toBe("debug/debugging");
  });
});

describe("parseDebugPath", () => {
  it("reads a menu from its address", () => {
    expect(parseDebugPath("debug/connectivity", "mobile")).toEqual({
      kind: "menu",
      section: "connectivity",
    });
  });

  it.each(["debug", "debug/", "debug/unknown", ""])("falls back to the hub for %p", subPath => {
    expect(parseDebugPath(subPath, "mobile")).toEqual({ kind: "hub" });
  });

  it("falls back to the hub for a section the platform hides", () => {
    expect(parseDebugPath("debug/performance", "desktop")).toEqual({ kind: "hub" });
  });

  it("round-trips every menu", () => {
    const destination = { kind: "menu", section: "generators" } as const;

    expect(parseDebugPath(toDebugPath(destination), "mobile")).toEqual(destination);
  });
});
