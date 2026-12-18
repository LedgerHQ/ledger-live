import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { Source, useCustomPath } from "@ledgerhq/live-common/hooks/recoverFeatureFlag";
import {
  doneState,
  restoreRecoverState,
  useRestoreDismissal,
} from "@features/flow-device-onboarding";
import { OnboardingStep } from "@features/platform-device-onboarding";
import { useFeature } from "@features/platform-feature-flags";
import type { RecoverState } from "~/renderer/screens/recover/Player";
import type { DeviceOnboardingFlowHostRun } from "../components/DeviceOnboardingFlowHost/types";
import { useRecoverRestoreOpen } from "../components/RecoverRestoreRoutes";

type Input = Readonly<{
  run: DeviceOnboardingFlowHostRun;
  device: Device | null;
  enabled: boolean;
}>;

export function useRecoverRestoreHandoff({ run, device, enabled }: Input) {
  const location = useLocation();
  const navigate = useNavigate();
  const isOpen = useRecoverRestoreOpen();
  const recover = useFeature("protectServicesDesktop");
  const path = useCustomPath(recover, "restore", Source.LLD_ONBOARDING_24);
  const available = enabled && !!path && !!device && !!run.device;
  const lastSetupState =
    run.context?.currentSetupStep === OnboardingStep.RecoverRestore
      ? restoreRecoverState
      : run.state;
  const { dismiss, visibleState: restoreState } = useRestoreDismissal(lastSetupState, available);
  const visibleState = run.state === restoreRecoverState ? restoreState : run.state;
  const shouldPause = (isOpen && run.state !== doneState) || visibleState === restoreRecoverState;
  const { send } = run;
  const paused = run.context?.pollingPaused;

  useEffect(() => {
    if (!shouldPause) return;
    send({ type: "PAUSE_POLLING" });
    return () => {
      send({ type: "RESUME_POLLING" });
    };
  }, [send, shouldPause]);

  useEffect(() => {
    if (isOpen && visibleState === restoreRecoverState) dismiss();
  }, [dismiss, isOpen, visibleState]);

  useEffect(() => {
    if (isOpen || !shouldPause || !paused || !path || !device) return;
    const state: RecoverState = {
      fromOnboarding: true,
      deviceOnboardingLocation: location,
      setupDevice: device,
      deviceId: device.deviceId,
    };
    navigate(path, { state });
  }, [device, isOpen, location, navigate, path, paused, shouldPause]);

  return { visibleState, focused: !isOpen };
}
