import React from "react";
import { HardResetView } from "./HardResetView";
import { HideOnRenderError } from "./HideOnRenderError";
import { useHardResetViewModel } from "./useHardResetViewModel";

function HardResetContent() {
  return <HardResetView {...useHardResetViewModel()} />;
}

export function HardReset() {
  return (
    <HideOnRenderError>
      <HardResetContent />
    </HideOnRenderError>
  );
}
