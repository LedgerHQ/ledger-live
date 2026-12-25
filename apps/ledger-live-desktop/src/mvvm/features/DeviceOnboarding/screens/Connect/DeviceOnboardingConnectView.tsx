import React from "react";
import { BackCloseBar } from "@features/flow-device-onboarding/web";
import { ConnectNewDevice } from "LLD/components/ConnectNewDevice";
import { DeviceOnboardingFunnel } from "../Funnel/DeviceOnboardingFunnel";
import type { DeviceOnboardingConnectViewModel } from "./useDeviceOnboardingConnectViewModel";

const CONNECT_DELAYS = { success: 0 };

export function DeviceOnboardingConnectView({
  connectAttempt,
  funnel,
  host,
  backLabel,
  closeLabel,
  onConnected,
  onDeviceNotFound,
  onLeave,
  onClose,
}: DeviceOnboardingConnectViewModel) {
  if (funnel) return <DeviceOnboardingFunnel {...funnel} host={host} />;

  return (
    <div className="flex size-full flex-col bg-canvas" data-testid="device-onboarding-connect">
      <BackCloseBar
        backLabel={backLabel}
        closeLabel={closeLabel}
        onBack={onLeave}
        onClose={onClose}
      />
      <div className="flex min-h-0 flex-1 flex-col">
        <ConnectNewDevice
          key={connectAttempt}
          sourceFlow="onboarding"
          delays={CONNECT_DELAYS}
          onConnected={onConnected}
          onClose={onLeave}
          onDeviceNotFound={onDeviceNotFound}
        />
      </div>
    </div>
  );
}
