import React from "react";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import type { DeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { DeviceOnboardingFlowHost } from "../../components/DeviceOnboardingFlowHost";
import { useDeviceOnboardingFunnelViewModel } from "./useDeviceOnboardingFunnelViewModel";

export type DeviceOnboardingFunnelProps = DeviceOnboardingQaFunnelProps &
  Readonly<{ host?: DeviceOnboardingRunHost }>;

/**
 * Thin QA adapter that mounts the route-agnostic DeviceOnboardingFlowHost.
 * The full-viewport box gives the host's `size-full` a real height inside the QA card.
 */
export function DeviceOnboardingFunnel(funnel: DeviceOnboardingFunnelProps) {
  return (
    <div className="fixed inset-0 z-10 bg-canvas">
      <DeviceOnboardingFlowHost {...useDeviceOnboardingFunnelViewModel(funnel)} />
      <div className="pointer-events-none fixed start-16 top-16 z-20 flex items-center gap-8 rounded-md bg-surface/80 px-8 py-4 body-4 text-muted">
        <span data-testid="device-onboarding-qa-status">Status: {funnel.status}</span>
        <span data-testid="device-onboarding-qa-read-only">
          Read-only: {funnel.wasReadOnlyAtEntry ? "yes" : "no"}
        </span>
        {funnel.error ? (
          <span data-testid="device-onboarding-qa-error">Error: {funnel.error}</span>
        ) : null}
      </div>
    </div>
  );
}
