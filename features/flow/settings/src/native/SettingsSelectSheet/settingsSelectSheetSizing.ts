/**
 * Sizing of the `QueuedBottomSheet` around `SettingsSelectSheetContent`. A searchable list keeps a
 * fixed height, so filtering never shrinks the sheet under the keyboard.
 */
export function getSettingsSelectSheetSizing(hasSearch: boolean) {
  return hasSearch
    ? ({ snapPoints: "fullWithOffset" } as const)
    : ({
        enableDynamicSizing: true,
        maxDynamicContentSize: "fullWithOffset",
        contentHasBottomSpace: true,
      } as const);
}
