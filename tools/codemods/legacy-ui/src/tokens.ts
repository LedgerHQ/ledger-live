import { radii, SCALES_SOURCE, space } from "./scales.ts";

export const LUMEN_TOKENS_SOURCE = "@ledgerhq/lumen-design-core ledgerLiveThemes.light";

export type TokenEntry = {
  readonly index: number;
  readonly px: number;
  readonly token: string;
  readonly sources: {
    readonly nativeUi: string;
    readonly lumen: string;
  };
};

function entries(
  scale: readonly number[],
  tokens: readonly string[],
  lumenGroup: string,
): readonly TokenEntry[] {
  return tokens.map((token, index) => ({
    index,
    px: scale[index],
    token,
    sources: { nativeUi: SCALES_SOURCE, lumen: `${LUMEN_TOKENS_SOURCE}.${lumenGroup}.${token}` },
  }));
}

export const SPACING_NAMES = [
  "s0",
  "s2",
  "s4",
  "s8",
  "s12",
  "s14",
  "s16",
  "s24",
  "s32",
  "s40",
  "s48",
  "s64",
  "s80",
  "s96",
] as const;

export const SPACING_TOKENS: readonly TokenEntry[] = entries(space, SPACING_NAMES, "spacings");

export const OFFSET_TOKENS: readonly TokenEntry[] = SPACING_TOKENS;

export const RADIUS_TOKENS: readonly TokenEntry[] = entries(
  radii,
  ["none", "xs", "sm"],
  "borderRadius",
);

export function tokenOf(table: readonly TokenEntry[], index: number): string | undefined {
  return table.find(entry => entry.index === index)?.token;
}

export function negatedToken(token: string): string {
  return `-${token}`;
}
