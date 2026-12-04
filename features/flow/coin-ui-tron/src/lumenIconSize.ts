const LUMEN_ICON_SIZES = [16, 20, 24, 40, 48, 56] as const;

type LumenIconSize = (typeof LUMEN_ICON_SIZES)[number];

/** The smallest Lumen icon size that fits `size`. */
export const toLumenIconSize = (size = 16): LumenIconSize =>
  LUMEN_ICON_SIZES.find(lumenSize => lumenSize >= size) ?? 56;
