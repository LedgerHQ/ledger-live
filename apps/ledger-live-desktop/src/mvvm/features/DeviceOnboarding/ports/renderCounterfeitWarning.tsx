import React from "react";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { CounterfeitWarningSlotProps } from "@features/flow-device-onboarding";
import CounterfeitWarningDialog from "LLD/features/Onboarding/components/CounterfeitWarningDialog";

/** Desktop implementation of the counterfeit warning slot, shared by the funnel and the Developer QA preview. */
export function renderCounterfeitWarning({
  isOpen,
  deviceModelId,
  ...props
}: CounterfeitWarningSlotProps) {
  return (
    <CounterfeitWarningDialog
      {...props}
      open={isOpen}
      deviceModelId={dmkToLedgerDeviceIdMap[deviceModelId]}
    />
  );
}
