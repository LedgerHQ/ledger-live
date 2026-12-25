import { useCallback } from "react";
import { useNavigate } from "react-router";
import type { DeviceOnboardingFlowHostProps } from "../../components/DeviceOnboardingFlowHost";
import type { DeviceOnboardingFunnelProps } from "./DeviceOnboardingFunnel";
import { useSeededSyncOfferFinish } from "../../hooks/useSeededSyncOfferFinish";
import { useRunLedgerDevice } from "./useRunLedgerDevice";
import { useUnseededPostSetup } from "./useUnseededPostSetup";

export function useDeviceOnboardingFunnelViewModel({
  host,
  ...funnel
}: DeviceOnboardingFunnelProps): DeviceOnboardingFlowHostProps {
  // The host is route-agnostic: the QA screen, which lives inside the app Router, owns the exit to "/".
  const navigate = useNavigate();
  const onExitToApp = useCallback(() => navigate("/"), [navigate]);
  const unseeded = useUnseededPostSetup(funnel);
  const finishSyncOffer = useSeededSyncOfferFinish({
    device: useRunLedgerDevice(funnel.run),
    wasReadOnlyAtEntry: funnel.wasReadOnlyAtEntry,
  });

  return {
    run: funnel.run,
    ...unseeded,
    onFinishSyncOffer: funnel.applyExits
      ? finishSyncOffer
      : (funnel.onDismissFunnel ?? funnel.onClose),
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
