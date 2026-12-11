import React from "react";
import { DESKTOP_GLOW_PARAMS, Glow } from "@shared/ui-glow/web";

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
