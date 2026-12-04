/** Where the scales below are read from; `test/scales.test.ts` fails when they drift from it. */
export const SCALES_SOURCE = "libs/ui/packages/native/src/styles/theme.ts";

/** native-ui `space`: the index of a styled-system space prop to its px value. */
export const space: readonly number[] = [0, 2, 4, 8, 12, 14, 16, 24, 32, 40, 48, 64, 80, 96, 120];

/** native-ui `radii`: the index of a radius prop to its px value. */
export const radii: readonly number[] = [0, 4, 8];
