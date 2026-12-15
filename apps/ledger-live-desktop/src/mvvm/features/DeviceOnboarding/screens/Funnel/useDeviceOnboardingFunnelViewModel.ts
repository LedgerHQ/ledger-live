import type { DeviceOnboardingFlowHostProps } from "../../components/DeviceOnboardingFlowHost";
import type { DeviceOnboardingFunnelProps } from "./DeviceOnboardingFunnel";

export function useDeviceOnboardingFunnelViewModel({
  host,
  ...funnel
}: DeviceOnboardingFunnelProps): DeviceOnboardingFlowHostProps {
  return {
    run: funnel.run,
    applyExits: funnel.applyExits,
    onClose: funnel.onClose,
    onDismissFunnel: funnel.onDismissFunnel,
    onRetry: funnel.onRetry,
    closeFirmwareHandover: funnel.closeFirmwareHandover ?? host?.closeFirmwareHandover,
    updateHost: host
      ? { sessionDevice: host.sessionDevice, updateFlow: host.updateFlow }
      : undefined,
  };
}
