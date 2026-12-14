import { ledgerLiveThemes } from "@ledgerhq/lumen-design-core";

export type ColorScheme = keyof typeof ledgerLiveThemes;

export const getWindowBackgroundColor = (colorScheme: ColorScheme): string =>
  ledgerLiveThemes[colorScheme].colors.bg.canvas;
