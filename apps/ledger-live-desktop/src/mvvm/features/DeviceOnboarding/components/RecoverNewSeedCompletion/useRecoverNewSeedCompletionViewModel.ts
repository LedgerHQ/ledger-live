import { SeedPath } from "@features/platform-device-onboarding";
import { useSelector } from "LLD/hooks/redux";
import type { RecoverState } from "~/renderer/screens/recover/Player";
import { useLedgerSyncActivation } from "../../hooks/useLedgerSyncActivation";
import { useUnseededDoneTracking } from "../../hooks/useUnseededDoneTracking";
import { useUnseededLedgerSyncEligibility } from "../../hooks/useUnseededLedgerSyncEligibility";
import { useUnseededLedgerSyncOffer } from "../../hooks/useUnseededLedgerSyncOffer";
import { useUnseededSuccessFinish } from "../../hooks/useUnseededSuccessFinish";
import type { DeviceOnboardingFlowHostViewProps } from "../DeviceOnboardingFlowHost/types";
import { toSyncOffer } from "../DeviceOnboardingFlowHost/toSyncOffer";

export type RecoverNewSeedCompletionProps = NonNullable<RecoverState["newSeedCompletion"]> &
  Pick<RecoverState, "setupDevice">;

export function useRecoverNewSeedCompletionViewModel({
  setupDevice,
  wasReadOnlyAtEntry,
  funnel,
  firmwareKind,
}: RecoverNewSeedCompletionProps): DeviceOnboardingFlowHostViewProps {
  const isDeviceConnected = useSelector(
    state =>
      setupDevice != null &&
      state.devices.devices.some(
        device =>
          device.deviceId === setupDevice.deviceId || device.modelId === setupDevice.modelId,
      ),
  );
  const { offered } = useUnseededLedgerSyncEligibility({ isSetupDone: true, isDeviceConnected });
  const activation = useLedgerSyncActivation();
  const offer = useUnseededLedgerSyncOffer({ isOffered: offered, activation });
  const trackUnseededDone = useUnseededDoneTracking({ funnel, firmwareKind, syncOffered: offered });
  const onFinish = useUnseededSuccessFinish({
    device: setupDevice ?? null,
    seedPath: SeedPath.NewSeed,
    deviceSaved: true,
    wasReadOnlyAtEntry,
    sawRecoverPitch: true,
    trackUnseededDone,
  });

  return {
    model: { status: "success", success: { onFinish }, quitConfirmation: null },
    continueOnDevice: null,
    syncOffer: toSyncOffer(offer, true, funnel?.props ?? null),
    updateDialogs: null,
    languageOffer: null,
  };
}
