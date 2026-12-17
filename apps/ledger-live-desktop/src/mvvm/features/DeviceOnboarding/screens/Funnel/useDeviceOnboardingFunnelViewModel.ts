import { useCallback } from "react";
import { useNavigate } from "react-router";
import type { DeviceOnboardingFlowHostProps } from "../../components/DeviceOnboardingFlowHost";
import type { DeviceOnboardingFunnelProps } from "./DeviceOnboardingFunnel";
import { useUnseededPostSetup } from "./useUnseededPostSetup";

export function useDeviceOnboardingFunnelViewModel({
  host,
  ...funnel
}: DeviceOnboardingFunnelProps): DeviceOnboardingFlowHostProps {
  // The host is route-agnostic: the QA screen, which lives inside the app Router, owns the exit to "/".
  const navigate = useNavigate();
  const onExitToApp = useCallback(() => navigate("/"), [navigate]);
  const postSetup = useUnseededPostSetup(funnel);

  return {
    run: funnel.run,
    postSetup,
    applyExits: funnel.applyExits,
    onClose: funnel.onClose,
    onExitToApp,
    onDismissFunnel: funnel.onDismissFunnel,
    onRetry: funnel.onRetry,
    closeFirmwareHandover: funnel.closeFirmwareHandover ?? host?.closeFirmwareHandover,
    updateHost: host
      ? { sessionDevice: host.sessionDevice, updateFlow: host.updateFlow }
      : undefined,
  };
}
