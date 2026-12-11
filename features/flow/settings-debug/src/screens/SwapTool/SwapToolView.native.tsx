import React from "react";
import { Box, Checkbox } from "@ledgerhq/lumen-ui-rnative";
import type { useSwapToolViewModel } from "./useSwapToolViewModel";

export function SwapToolView({
  providers,
  onToggleProvider,
}: Readonly<ReturnType<typeof useSwapToolViewModel>>) {
  return (
    <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
      {providers.map(({ id, label, isDisabled }) => (
        <Checkbox
          key={id}
          label={label}
          checked={isDisabled}
          onCheckedChange={() => onToggleProvider(id)}
        />
      ))}
    </Box>
  );
}
