import React from "react";
import { Navigate } from "react-router";
import { ConnectNewDevice } from "LLD/components/ConnectNewDevice";
import OnboardingNavHeader from "~/renderer/components/Onboarding/OnboardingNavHeader";
import { DeviceOnboardingFunnel } from "../Funnel/DeviceOnboardingFunnel";
import { NANO_ONBOARDING_ROUTE } from "../../utils/routes";
import type { DeviceOnboardingConnectViewModel } from "./useDeviceOnboardingConnectViewModel";

export function DeviceOnboardingConnectView({
  isEnabled,
  connectAttempt,
  funnel,
  onConnected,
  onDeviceNotFound,
  onLeave,
}: DeviceOnboardingConnectViewModel) {
  if (!isEnabled) return <Navigate to={NANO_ONBOARDING_ROUTE} replace />;

  if (funnel) return <DeviceOnboardingFunnel {...funnel} />;

  return (
    <div className="relative flex size-full flex-col" data-testid="device-onboarding-connect">
      <OnboardingNavHeader onClickPrevious={onLeave} />
      <div className="flex min-h-0 flex-1 flex-col pt-96">
        <ConnectNewDevice
          key={connectAttempt}
          sourceFlow="onboarding"
          onConnected={onConnected}
          onClose={onLeave}
          onDeviceNotFound={onDeviceNotFound}
        />
      </div>
    </div>
  );
}
