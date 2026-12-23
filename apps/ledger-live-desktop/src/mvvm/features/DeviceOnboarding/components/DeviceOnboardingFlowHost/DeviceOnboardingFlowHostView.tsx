import React from "react";
import { FlowScreen } from "@features/flow-device-onboarding";
import { AllowManagerDialog, SyncOfferScreen } from "@features/flow-device-onboarding/web";
import { renderSkipLedgerSync } from "../SkipLedgerSyncDialog";
import { DeviceLanguageDialog } from "../DeviceLanguageDialog";
import { DeviceOnboardingUpdateDialogs } from "../DeviceOnboardingUpdateDialogs";
import { WithDeviceOnboardingFlowPorts } from "../../ports/WithDeviceOnboardingFlowPorts";
import type { DeviceOnboardingFlowHostViewProps } from "./types";

export function DeviceOnboardingFlowHostView({
  model,
  continueOnDevice,
  syncOffer,
  updateDialogs,
  languageOffer,
}: DeviceOnboardingFlowHostViewProps) {
  return (
    <div className="size-full" data-testid="device-onboarding-flow-host">
      <WithDeviceOnboardingFlowPorts>
        {syncOffer ? (
          <>
            <SyncOfferScreen {...syncOffer.screen} renderSkipLedgerSync={renderSkipLedgerSync} />
            {syncOffer.activationRun}
          </>
        ) : (
          <FlowScreen model={model} />
        )}
        {languageOffer ? <DeviceLanguageDialog {...languageOffer} /> : null}
        {continueOnDevice ? <AllowManagerDialog {...continueOnDevice} /> : null}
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
