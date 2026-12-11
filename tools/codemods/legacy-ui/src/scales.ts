// Source of the scales below; test/scales.test.ts fails when they drift from it.
export const SCALES_SOURCE = "libs/ui/packages/native/src/styles/theme.ts";

export const space: readonly number[] = [0, 2, 4, 8, 12, 14, 16, 24, 32, 40, 48, 64, 80, 96, 120];

export const radii: readonly number[] = [0, 4, 8];

export const SCALE_TABLES = {
  space: { values: space, source: SCALES_SOURCE },
  radii: { values: radii, source: SCALES_SOURCE },
} as const;
