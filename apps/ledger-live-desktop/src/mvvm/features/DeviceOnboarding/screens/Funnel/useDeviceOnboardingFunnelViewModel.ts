import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { toUnseededDone } from "@features/flow-device-onboarding";
import type { DeviceOnboardingFlowHostProps } from "../../components/DeviceOnboardingFlowHost";
import { useRecoverNewSeedActions } from "../../hooks/useRecoverNewSeedActions";
import { useRecoverNewSeedAvailable } from "../../hooks/useRecoverNewSeedAvailable";
import type { DeviceOnboardingFunnelProps } from "./DeviceOnboardingFunnel";

function useUnseededPostSetup({
  run,
  applyExits,
  wasReadOnlyAtEntry,
  onDismissFunnel,
  onClose,
}: DeviceOnboardingFunnelProps): DeviceOnboardingFlowHostProps["recoverNewSeed"] {
  const context = run.snapshot?.context;
  const modelId = context ? dmkToLedgerDeviceIdMap[context.deviceModelId] : null;
  const recoverAvailable = useRecoverNewSeedAvailable(modelId);
  const [pastRecover, setPastRecover] = useState(false);
  const onContinue = useCallback(() => setPastRecover(true), []);
  const { showsDetail, remindLater, openRecover } = useRecoverNewSeedActions({
    funnel: null,
    device: run.liveDevice && modelId ? { ...run.liveDevice, modelId } : null,
    wasReadOnlyAtEntry,
    trackUnseededDone: () => undefined,
    onContinue,
  });
  const done =
    run.state === "done" && context?.onboardedOnEntry === false
      ? toUnseededDone({ seedPath: context.seedPath, recoverAvailable, pastRecover })
      : null;

  if (done?.status !== "recoverNewSeed") return null;
  return {
    showsDetail,
    onSkip: onContinue,
    onRemindLater: applyExits ? remindLater : onContinue,
    onOpenLiveApp: applyExits ? openRecover : (onDismissFunnel ?? onClose),
  };
}

export function useDeviceOnboardingFunnelViewModel({
  host,
  ...funnel
}: DeviceOnboardingFunnelProps): DeviceOnboardingFlowHostProps {
  // The host is route-agnostic: the QA screen, which lives inside the app Router, owns the exit to "/".
  const navigate = useNavigate();
  const onExitToApp = useCallback(() => navigate("/"), [navigate]);
  const recoverNewSeed = useUnseededPostSetup(funnel);

  return {
    run: funnel.run,
    recoverNewSeed,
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
