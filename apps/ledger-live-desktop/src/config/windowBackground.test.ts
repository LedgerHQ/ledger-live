import { ledgerLiveThemes } from "@ledgerhq/lumen-design-core";
import { getWindowBackgroundColor } from "./windowBackground";

describe("getWindowBackgroundColor", () => {
  it.each(["light", "dark"] as const)("should use the Lumen %s canvas color", colorScheme => {
    expect(getWindowBackgroundColor(colorScheme)).toBe(
      ledgerLiveThemes[colorScheme].colors.bg.canvas,
    );
  });
});
