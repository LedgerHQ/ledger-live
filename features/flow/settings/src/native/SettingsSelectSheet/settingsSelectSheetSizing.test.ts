import { getSettingsSelectSheetSizing } from "./settingsSelectSheetSizing";

describe("getSettingsSelectSheetSizing", () => {
  it("keeps a searchable sheet at a fixed height so the keyboard never hides it", () => {
    expect(getSettingsSelectSheetSizing(true)).toEqual({ snapPoints: "fullWithOffset" });
  });

  it("sizes a sheet without search to its content, below the top of the screen", () => {
    expect(getSettingsSelectSheetSizing(false)).toEqual({
      enableDynamicSizing: true,
      maxDynamicContentSize: "fullWithOffset",
      contentHasBottomSpace: true,
    });
  });
});
