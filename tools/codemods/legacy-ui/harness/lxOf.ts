import type { Box } from "@ledgerhq/lumen-ui-rnative";
import type { ComponentProps } from "react";
import type { TokenResolution } from "../src/rows.ts";

export type Lx = NonNullable<ComponentProps<typeof Box>["lx"]>;

export function lxOf(resolution: TokenResolution | undefined): Lx | undefined {
  return resolution && "lx" in resolution
    ? (Object.fromEntries(resolution.lx) as unknown as Lx)
    : undefined;
}

export function styleOf(resolution: TokenResolution | undefined): Record<string, number | string> {
  return resolution && "style" in resolution ? Object.fromEntries(resolution.style) : {};
}
