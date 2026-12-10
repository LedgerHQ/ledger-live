import React from "react";
import { Glow, type GlowParams } from "@shared/ui-glow/web";

const DESKTOP_GLOW_PARAMS: Partial<GlowParams> = {
  intensity: 0.47,
  opacity: 0.42,
  grain: 0.33,
  grainSize: 1,
  chroma: 0.07,
  dark: 0,
  softness: 1.43,
  width: 1.1,
  reach: 0.11,
  topReach: 1.47,
  contrast: 0.16,
  spreadX: 2.88,
  balance: 1,
};

export function TopGlow({ testID }: Readonly<{ testID: string }>) {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10">
      <Glow
        testID={testID}
        showTop
        showBottom={false}
        canvasColor="var(--background-canvas)"
        params={DESKTOP_GLOW_PARAMS}
      />
    </div>
  );
}
