import { useCallback, useState } from "react";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import {
  doneState,
  toUnseededDone,
  useRestoreDismissal,
  useUnseededFunnelTracking,
} from "@features/flow-device-onboarding";
import type { DeviceOnboardingFlowHostProps } from "LLD/features/DeviceOnboarding/components/DeviceOnboardingFlowHost";
import { FUNNEL_PLATFORM } from "LLD/features/DeviceOnboarding/funnelPlatform";
import { useRecoverNewSeedActions } from "LLD/features/DeviceOnboarding/hooks/useRecoverNewSeedActions";
import { useRecoverNewSeedAvailable } from "LLD/features/DeviceOnboarding/hooks/useRecoverNewSeedAvailable";
import { useRecoverRestoreAvailable } from "LLD/features/DeviceOnboarding/hooks/useRecoverRestoreAvailable";
import { useUnseededLedgerSyncEligibility } from "LLD/features/DeviceOnboarding/hooks/useUnseededLedgerSyncEligibility";
import { useUnseededDoneTracking } from "LLD/features/DeviceOnboarding/hooks/useUnseededDoneTracking";
import { useUnseededSuccessFinish } from "LLD/features/DeviceOnboarding/hooks/useUnseededSuccessFinish";
import type { DeviceOnboardingFunnelProps } from "./DeviceOnboardingFunnel";
import { useRunLedgerDevice } from "./useRunLedgerDevice";

export function useUnseededPostSetup({
  run,
  applyExits,
  wasReadOnlyAtEntry,
  onDismissFunnel,
  onClose,
}: DeviceOnboardingFunnelProps): Pick<
  DeviceOnboardingFlowHostProps,
  "postSetup" | "restoreDismissal" | "unseededFunnelProps" | "unseededSyncOffered"
> {
  const context = run.snapshot?.context;
  const modelId = context ? dmkToLedgerDeviceIdMap[context.deviceModelId] : null;
  const device = useRunLedgerDevice(run);
  const isUnseededDone = run.state === doneState && run.context?.onboardedOnEntry === false;
  const recoverAvailable = useRecoverNewSeedAvailable(modelId);
  const [pastRecover, setPastRecover] = useState(false);
  const done =
    isUnseededDone && context
      ? toUnseededDone({ seedPath: context.seedPath, recoverAvailable, pastRecover })
      : null;
  const sync = useUnseededLedgerSyncEligibility({
    isSetupDone: isUnseededDone && done?.status !== "recoverNewSeed",
    isDeviceConnected: run.device !== null,
  });
  const recoverRestoreAvailable = useRecoverRestoreAvailable();
  const restoreDismissal = useRestoreDismissal(
    run.state,
    recoverRestoreAvailable,
    context?.currentSetupStep,
  );
  const funnel = useUnseededFunnelTracking({
    machineState: restoreDismissal.visibleState,
    machineContext: applyExits ? (context ?? null) : null,
    focused: true,
    actorRef: run.actorRef,
    platform: FUNNEL_PLATFORM,
    ledgerSyncEligible: sync.eligible,
  });
  const trackUnseededDone = useUnseededDoneTracking({
    funnel,
    firmwareKind: context?.firmware?.kind ?? null,
    syncOffered: sync.offered,
  });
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
    seedPath: context?.seedPath ?? null,
    wasReadOnlyAtEntry,
    sawRecoverPitch: pastRecover,
    trackUnseededDone,
  });

  const dismiss = onDismissFunnel ?? onClose;
  const onFinish = applyExits ? finish : dismiss;
  let postSetup: DeviceOnboardingFlowHostProps["postSetup"] = null;
  if (done?.status === "recoverNewSeed") {
    postSetup = {
      status: "recoverNewSeed",
      recoverNewSeed: {
        funnel,
        showsDetail,
        onSkip: onContinue,
        onRemindLater: applyExits ? remindLater : onContinue,
        onOpenLiveApp: applyExits ? openRecover : dismiss,
      },
    };
  } else if (done?.status === "success") {
    postSetup = { status: "success", success: { onFinish }, quitConfirmation: null };
  } else if (isUnseededDone && context) {
    postSetup = {
      status: "unseededSuccessKaraoke",
      unseededSuccessKaraoke: { onDone: onFinish },
      quitConfirmation: null,
    };
  }

  return {
    postSetup,
    restoreDismissal,
    unseededFunnelProps: funnel?.props ?? null,
    unseededSyncOffered: sync.offered,
  };
}
