import { setupCardBackground } from "./setupCardColors";

describe("setupCardBackground", () => {
  it.each([
    ["light", false, "rgba(0, 0, 0, 0.06)"],
    ["light", true, "rgba(0, 0, 0, 0.2)"],
    ["dark", false, "rgba(255, 255, 255, 0.12)"],
    ["dark", true, "rgba(255, 255, 255, 0.2)"],
  ] as const)("should give the %s scheme, pressed %s, %s", (scheme, pressed, expected) => {
    expect(setupCardBackground(scheme, pressed)).toBe(expected);
  });
});
