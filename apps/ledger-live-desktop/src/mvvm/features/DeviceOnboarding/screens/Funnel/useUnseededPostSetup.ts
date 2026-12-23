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
import { useRecoverNewSeedOpen } from "LLD/features/DeviceOnboarding/components/RecoverNewSeedRoutes";
import { useRecoverRestoreAvailable } from "LLD/features/DeviceOnboarding/hooks/useRecoverRestoreAvailable";
import { useUnseededLedgerSyncEligibility } from "LLD/features/DeviceOnboarding/hooks/useUnseededLedgerSyncEligibility";
import { useUnseededDoneTracking } from "LLD/features/DeviceOnboarding/hooks/useUnseededDoneTracking";
import { useUnseededSuccessFinish } from "LLD/features/DeviceOnboarding/hooks/useUnseededSuccessFinish";
import type { DeviceOnboardingFunnelProps } from "./DeviceOnboardingFunnel";
import { useRunLedgerDevice } from "./useRunLedgerDevice";

function recoverExits(
  actions: ReturnType<typeof useRecoverNewSeedActions>,
  applyExits: DeviceOnboardingFunnelProps["applyExits"],
  dismiss: () => void,
  onContinue: () => void,
) {
  if (!applyExits) {
    return { onClose: dismiss, onRemindLater: onContinue, onOpenLiveApp: dismiss };
  }
  return {
    onClose: actions.closePitch,
    onRemindLater: actions.remindLater,
    onOpenLiveApp: actions.openRecover,
  };
}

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
  const recoverOpen = useRecoverNewSeedOpen();
  const funnel = useUnseededFunnelTracking({
    machineState: restoreDismissal.visibleState,
    machineContext: applyExits ? (context ?? null) : null,
    focused: !recoverOpen,
    actorRef: run.actorRef,
    platform: FUNNEL_PLATFORM,
    ledgerSyncEligible: sync.eligible,
  });
  const firmwareKind = context?.firmware?.kind ?? null;
  const trackUnseededDone = useUnseededDoneTracking({
    funnel,
    firmwareKind,
    syncOffered: sync.offered,
  });
  const onContinue = useCallback(() => setPastRecover(true), []);
  const recover = useRecoverNewSeedActions({
    funnel,
    firmwareKind,
    device,
    wasReadOnlyAtEntry,
    onContinue,
  });
  const finish = useUnseededSuccessFinish({
    device,
    seedPath: context?.seedPath ?? null,
    deviceSaved: recover.deviceSaved,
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
        showsDetail: recover.showsDetail,
        onSkip: onContinue,
        ...recoverExits(recover, applyExits, dismiss, onContinue),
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
