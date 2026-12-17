import { useCallback, useState } from "react";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { doneState, toUnseededDone, useUnseededFunnel } from "@features/flow-device-onboarding";
import type { DeviceOnboardingFlowHostProps } from "../../components/DeviceOnboardingFlowHost";
import { FUNNEL_PLATFORM } from "../../funnelPlatform";
import { useRecoverNewSeedActions } from "../../hooks/useRecoverNewSeedActions";
import { useRecoverNewSeedAvailable } from "../../hooks/useRecoverNewSeedAvailable";
import { useUnseededDoneTracking } from "../../hooks/useUnseededDoneTracking";
import { useUnseededSuccessFinish } from "../../hooks/useUnseededSuccessFinish";
import type { DeviceOnboardingFunnelProps } from "./DeviceOnboardingFunnel";
import { useRunLedgerDevice } from "./useRunLedgerDevice";

export function useUnseededPostSetup({
  run,
  applyExits,
  wasReadOnlyAtEntry,
  onDismissFunnel,
  onClose,
}: DeviceOnboardingFunnelProps): DeviceOnboardingFlowHostProps["postSetup"] {
  const context = run.snapshot?.context;
  const modelId = context ? dmkToLedgerDeviceIdMap[context.deviceModelId] : null;
  const device = useRunLedgerDevice(run);
  const funnel = useUnseededFunnel(
    applyExits ? (context ?? null) : null,
    run.actorRef?.current ?? null,
    FUNNEL_PLATFORM,
  );
  const trackUnseededDone = useUnseededDoneTracking({
    funnel,
    firmwareKind: context?.firmware?.kind ?? null,
  });
  const recoverAvailable = useRecoverNewSeedAvailable(modelId);
  const [pastRecover, setPastRecover] = useState(false);
  const onContinue = useCallback(() => setPastRecover(true), []);
  const { showsDetail, remindLater, openRecover } = useRecoverNewSeedActions({
    funnel,
    device,
    wasReadOnlyAtEntry,
    trackUnseededDone,
    onContinue,
  });
  const finish = useUnseededSuccessFinish({
    device,
    wasReadOnlyAtEntry,
    sawRecoverPitch: pastRecover,
    trackUnseededDone,
  });

  if (run.state !== doneState || context?.onboardedOnEntry !== false) return null;

  const dismiss = onDismissFunnel ?? onClose;
  const done = toUnseededDone({ seedPath: context.seedPath, recoverAvailable, pastRecover });
  if (done?.status === "recoverNewSeed") {
    return {
      status: "recoverNewSeed",
      recoverNewSeed: {
        funnel,
        showsDetail,
        onSkip: onContinue,
        onRemindLater: applyExits ? remindLater : onContinue,
        onOpenLiveApp: applyExits ? openRecover : dismiss,
      },
    };
  }

  const onFinish = applyExits ? finish : dismiss;
  return done?.status === "success"
    ? { status: "success", success: { onFinish }, quitConfirmation: null }
    : {
        status: "unseededSuccessKaraoke",
        unseededSuccessKaraoke: { onDone: onFinish },
        quitConfirmation: null,
      };
}
