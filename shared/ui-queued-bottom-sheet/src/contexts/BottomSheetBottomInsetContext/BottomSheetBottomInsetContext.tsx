import React from "react";

export const BottomSheetBottomInsetContext = React.createContext(0);

/**
 * Bottom safe area the sheet leaves for its content, in px, to add to the `paddingBottom` the
 * design asks for. On a dynamically sized sheet without a footer it grows to clear the open
 * keyboard (iOS, Android 15+). `0` outside a sheet and wherever the sheet already covers the area.
 */
export function useBottomSheetBottomInset(): number {
  return React.useContext(BottomSheetBottomInsetContext);
}
