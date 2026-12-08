import { useCallback, useEffect, useRef, useState } from "react";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { blockBack, quitOrLeaveSession } from "@features/flow-device-onboarding";
import { isFirmwareUpdateDelegated, type SeedPath } from "@features/platform-device-onboarding";
import { resetToPortfolio } from "LLM/features/DeviceOnboarding/utils/exitActions";
import type { DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";

type Input = Readonly<{
  navigation: NavigationProp<ParamListBase>;
  onboarding: DeviceOnboardingSession;
  trackAbort: () => void;
  /** The unseeded setup is finished: leaving from its success screen counts as done. */
  trackDone: () => void;
  confirmsQuit: boolean;
  unseeded: boolean;
  seedPath: SeedPath | null;
  dismissRestore: () => boolean;
  closeFirmwareHandover: () => void;
}>;

/** Every way out of the Funnel: the back button, the close buttons and the quit confirmation. */
export function useFunnelLeave({
  navigation,
  onboarding,
  trackAbort,
  trackDone,
  confirmsQuit,
  unseeded,
  seedPath,
  dismissRestore,
  closeFirmwareHandover,
}: Input) {
  const allowLeave = useRef(false);
  const quitSent = useRef(false);
  const [quitConfirmationOpen, setQuitConfirmationOpen] = useState(false);
  const send = onboarding.send;

  const leave = useCallback(() => {
    allowLeave.current = true;
    if (onboarding.state === "done") trackDone();
    else trackAbort();
    onboarding.reset();
    navigation.goBack();
  }, [navigation, onboarding, trackAbort, trackDone]);

  const leaveFinishedSetup = useCallback(() => {
    allowLeave.current = true;
    trackDone();
    resetToPortfolio(navigation);
  }, [navigation, trackDone]);

  const leaveFirmwareReconnect = useCallback(() => {
    allowLeave.current = true;
    onboarding.abortFirmwareReconnect();
  }, [onboarding]);

  const quitMachine = useCallback(() => {
    send({ type: "QUIT" });
  }, [send]);

  const requestQuit = useCallback(() => {
    setQuitConfirmationOpen(true);
  }, []);

  const continueSetup = useCallback(() => {
    setQuitConfirmationOpen(false);
  }, []);

  const leaveWithoutSaving = useCallback(() => {
    if (quitSent.current) return;
    quitSent.current = true;
    setQuitConfirmationOpen(false);
    // The machine is already final here: QUIT has nowhere to go, and completed did not navigate.
    if (onboarding.state === "done") {
      allowLeave.current = true;
      trackDone();
      resetToPortfolio(navigation);
      return;
    }
    if (isFirmwareUpdateDelegated(onboarding.state)) closeFirmwareHandover();
    send({ type: "QUIT" });
  }, [closeFirmwareHandover, navigation, onboarding.state, send, trackDone]);

  if (!confirmsQuit && quitConfirmationOpen) setQuitConfirmationOpen(false);

  const quitOrLeave = useCallback(() => {
    quitOrLeaveSession({
      allowLeave: allowLeave.current,
      state: onboarding.state,
      status: onboarding.status,
      unseeded,
      seedPath,
      confirmsQuit,
      quitConfirmationOpen,
      leaveFirmwareReconnect,
      closeFirmwareHandover,
      requestQuit,
      continueSetup,
      quitMachine,
      leave,
      leaveFinishedSetup,
      dismissRestore,
    });
  }, [
    closeFirmwareHandover,
    continueSetup,
    dismissRestore,
    leave,
    leaveFinishedSetup,
    leaveFirmwareReconnect,
    onboarding.state,
    onboarding.status,
    quitConfirmationOpen,
    quitMachine,
    requestQuit,
    confirmsQuit,
    seedPath,
    unseeded,
  ]);

  useEffect(
    () =>
      navigation.addListener("beforeRemove", event => {
        blockBack(event, {
          allowLeave: allowLeave.current,
          state: onboarding.state,
          status: onboarding.status,
          unseeded,
          seedPath,
          confirmsQuit,
          quitConfirmationOpen,
          leaveFirmwareReconnect,
          closeFirmwareHandover,
          requestQuit,
          continueSetup,
          quitMachine,
          leave,
          leaveFinishedSetup,
          dismissRestore,
        });
      }),
    [
      closeFirmwareHandover,
      continueSetup,
      dismissRestore,
      leave,
      leaveFinishedSetup,
      leaveFirmwareReconnect,
      navigation,
      onboarding.state,
      onboarding.status,
      quitConfirmationOpen,
      quitMachine,
      requestQuit,
      confirmsQuit,
      seedPath,
      unseeded,
    ],
  );

  return {
    allowLeave,
    quitConfirmationOpen,
    leaveFirmwareReconnect,
    leaveFinishedSetup,
    quitMachine,
    requestQuit,
    continueSetup,
    leaveWithoutSaving,
    quitOrLeave,
    leaveFromHeader: confirmsQuit ? requestQuit : quitMachine,
  };
}
