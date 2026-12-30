import { ICONS_PER_ROW } from "../constants";

const PLACEHOLDER_ICON_ROW_COUNT = 3;
const PLACEHOLDER_COLOR_COUNT = 6;

export const placeholderIconRows: readonly (readonly string[])[] = Array.from(
  { length: PLACEHOLDER_ICON_ROW_COUNT },
  (_, row) => Array.from({ length: ICONS_PER_ROW }, (_unused, column) => `icon-${row}-${column}`),
);

export const placeholderColors: readonly string[] = Array.from(
  { length: PLACEHOLDER_COLOR_COUNT },
  (_, index) => `color-${index}`,
);
