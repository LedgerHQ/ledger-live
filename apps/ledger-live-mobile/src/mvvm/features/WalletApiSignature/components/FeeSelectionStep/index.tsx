import React, { Suspense, useCallback, useState } from "react";
import { FeeSelectionSheet } from "./FeeSelectionSheet";
import type { FeeSelectionStepProps } from "./types";

export type { FeeSelectionStepProps } from "./types";

export function FeeSelectionStep(props: FeeSelectionStepProps) {
  const [isCustomFeesOpen, setIsCustomFeesOpen] = useState(false);
  const onOpenCustomFees = useCallback(() => setIsCustomFeesOpen(true), []);
  const onCloseCustomFees = useCallback(() => setIsCustomFeesOpen(false), []);

  return (
    <Suspense fallback={null}>
      <FeeSelectionSheet
        {...props}
        isCustomFeesOpen={isCustomFeesOpen}
        onOpenCustomFees={onOpenCustomFees}
        onCloseCustomFees={onCloseCustomFees}
      />
    </Suspense>
  );
}
