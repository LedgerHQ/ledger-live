import type { FunnelProps } from "@features/platform-device-onboarding-analytics";
import type { useUnseededLedgerSyncOffer } from "../../hooks/useUnseededLedgerSyncOffer";
import type { DeviceOnboardingFlowHostSyncOffer } from "./types";

export function toSyncOffer(
  { isOpen, activationRun, ...screen }: ReturnType<typeof useUnseededLedgerSyncOffer>,
  isUnseeded: boolean,
  funnelProps: FunnelProps | null,
): DeviceOnboardingFlowHostSyncOffer | null {
  if (!isOpen) return null;
  return {
    screen: { ...screen, showGlow: isUnseeded, isUnseeded, funnelProps },
    activationRun,
  };
}
