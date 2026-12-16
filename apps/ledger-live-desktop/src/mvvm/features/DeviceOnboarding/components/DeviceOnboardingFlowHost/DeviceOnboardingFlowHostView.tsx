import React from "react";
import { FlowScreen } from "@features/flow-device-onboarding";
import { SyncOfferScreen } from "@features/flow-device-onboarding/web";
import { renderSkipLedgerSync } from "../SkipLedgerSyncDialog";
import { DeviceOnboardingUpdateDialogs } from "../DeviceOnboardingUpdateDialogs";
import { WithDeviceOnboardingFlowPorts } from "../../ports/WithDeviceOnboardingFlowPorts";
import type { DeviceOnboardingFlowHostViewProps } from "./types";

export function DeviceOnboardingFlowHostView({
  model,
  syncOffer,
  updateDialogs,
}: DeviceOnboardingFlowHostViewProps) {
  return (
    <div className="relative size-full" data-testid="device-onboarding-flow-host">
      <WithDeviceOnboardingFlowPorts>
        <FlowScreen model={model} />
        {syncOffer ? (
          <div className="absolute inset-0 z-10 bg-canvas">
            <SyncOfferScreen {...syncOffer.screen} renderSkipLedgerSync={renderSkipLedgerSync} />
          </div>
        ) : null}
        {syncOffer?.activationRun}
        {updateDialogs ? (
          <DeviceOnboardingUpdateDialogs
            sessionDevice={updateDialogs.sessionDevice}
            updateFlow={updateDialogs.updateFlow}
          />
        ) : null}
      </WithDeviceOnboardingFlowPorts>
    </div>
  );
}
