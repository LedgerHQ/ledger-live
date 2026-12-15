import React from "react";
import { ConnectNewDevice } from "LLD/components/ConnectNewDevice";
import { DeviceOnboardingHeader } from "../../components/DeviceOnboardingHeader";
import { DeviceOnboardingFunnel } from "../Funnel/DeviceOnboardingFunnel";
import type { DeviceOnboardingConnectViewModel } from "./useDeviceOnboardingConnectViewModel";

export function DeviceOnboardingConnectView({
  connectAttempt,
  funnel,
  host,
  onConnected,
  onDeviceNotFound,
  onLeave,
  onClose,
}: DeviceOnboardingConnectViewModel) {
  if (funnel) return <DeviceOnboardingFunnel {...funnel} host={host} />;

  return (
    <div className="flex size-full flex-col bg-canvas" data-testid="device-onboarding-connect">
      <DeviceOnboardingHeader onBack={onLeave} onClose={onClose} />
      <div className="flex min-h-0 flex-1 flex-col">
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
