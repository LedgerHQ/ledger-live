import React, { useMemo } from "react";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type {
  CounterfeitWarningSlotProps,
  DeviceOnboardingFlowPorts,
} from "@features/flow-device-onboarding";
import CounterfeitWarningDrawer from "LLM/features/Onboarding/components/CounterfeitWarningDrawer";

function renderCounterfeitWarning({ deviceModelId, ...props }: CounterfeitWarningSlotProps) {
  return (
    <CounterfeitWarningDrawer {...props} deviceModelId={dmkToLedgerDeviceIdMap[deviceModelId]} />
  );
}

/** Mobile implementation of the device onboarding flow ports. */
export function useDeviceOnboardingFlowPortsAdapter(): DeviceOnboardingFlowPorts {
  return useMemo(() => ({ renderCounterfeitWarning }), []);
}
