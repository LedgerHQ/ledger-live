import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import type { DeviceOnboardingFlowHostProps } from "../../components/DeviceOnboardingFlowHost";

export function useDeviceOnboardingFunnelViewModel(
  funnel: DeviceOnboardingQaFunnelProps,
): DeviceOnboardingFlowHostProps {
  return {
    run: funnel.run,
    applyExits: funnel.applyExits,
    onClose: funnel.onClose,
    onDismissFunnel: funnel.onDismissFunnel,
    onRetry: funnel.onRetry,
    closeFirmwareHandover: funnel.closeFirmwareHandover,
  };
}
