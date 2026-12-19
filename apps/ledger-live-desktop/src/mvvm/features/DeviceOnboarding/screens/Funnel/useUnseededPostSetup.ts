import { useCallback, useState } from "react";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import {
  doneState,
  toUnseededDone,
  useRestoreDismissal,
  useUnseededFunnelTracking,
} from "@features/flow-device-onboarding";
import type { DeviceOnboardingFlowHostProps } from "../../components/DeviceOnboardingFlowHost";
import { FUNNEL_PLATFORM } from "../../funnelPlatform";
import { useRecoverNewSeedActions } from "../../hooks/useRecoverNewSeedActions";
import { useRecoverNewSeedAvailable } from "../../hooks/useRecoverNewSeedAvailable";
import { useRecoverNewSeedOpen } from "../../components/RecoverNewSeedRoutes";
import { useUnseededLedgerSyncEligibility } from "../../hooks/useUnseededLedgerSyncEligibility";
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
}: DeviceOnboardingFunnelProps): Pick<
  DeviceOnboardingFlowHostProps,
  "postSetup" | "unseededFunnelProps" | "unseededSyncOffered"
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
  const { visibleState } = useRestoreDismissal(run.state, false);
  const recoverOpen = useRecoverNewSeedOpen();
  const funnel = useUnseededFunnelTracking({
    machineState: visibleState,
    machineContext: applyExits ? (context ?? null) : null,
    focused: !recoverOpen,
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
  const { showsDetail, remindLater, openRecover, closePitch, deviceSaved } =
    useRecoverNewSeedActions({
      funnel,
      device,
      wasReadOnlyAtEntry,
      onContinue,
    });
  const finish = useUnseededSuccessFinish({
    device,
    deviceSaved,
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
        onClose: applyExits ? closePitch : dismiss,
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
    unseededFunnelProps: funnel?.props ?? null,
    unseededSyncOffered: sync.offered,
  };
}
