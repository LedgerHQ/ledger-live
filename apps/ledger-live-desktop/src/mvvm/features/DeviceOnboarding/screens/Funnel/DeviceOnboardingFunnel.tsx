import React from "react";
import type { DeviceOnboardingFunnelProps as RunFunnelProps } from "@features/platform-device-onboarding";
import type { DeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { DeviceOnboardingFlowHost } from "../../components/DeviceOnboardingFlowHost";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";

export type DeviceOnboardingFunnelProps = RunFunnelProps &
  Readonly<{ host?: DeviceOnboardingRunHost; showQaStatus?: boolean }>;

/** Mounts the route-agnostic DeviceOnboardingFlowHost full screen. Only the QA tool shows its status. */
export function DeviceOnboardingFunnel(funnel: DeviceOnboardingFunnelProps) {
  return (
    <div className="fixed inset-0 z-10 bg-canvas">
      <DeviceOnboardingFlowHost {...useDeviceOnboardingFunnelViewModel(funnel)} />
      {funnel.showQaStatus ? (
        <div className="pointer-events-none fixed start-16 top-16 z-20 flex items-center gap-8 rounded-md bg-surface/80 px-8 py-4 body-4 text-muted">
          <span data-testid="device-onboarding-qa-status">Status: {funnel.status}</span>
          <span data-testid="device-onboarding-qa-read-only">
            Read-only: {funnel.wasReadOnlyAtEntry ? "yes" : "no"}
          </span>
          {funnel.error ? (
            <span data-testid="device-onboarding-qa-error">Error: {funnel.error}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
