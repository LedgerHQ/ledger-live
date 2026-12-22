import { useCallback, useEffect, useRef } from "react";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import {
  awaitingSessionAfterFirmwareUpdateState,
  blockBack,
  quitOrLeaveSession,
  useFunnelQuitCore,
} from "@features/flow-device-onboarding";
import type { SeedPath } from "@features/platform-device-onboarding";
import { resetToPortfolio } from "LLM/features/DeviceOnboarding/utils/exitActions";
import type { DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";

type Input = Readonly<{
  navigation: NavigationProp<ParamListBase>;
  onboarding: DeviceOnboardingSession;
  trackAbort: () => void;
  confirmsQuit: boolean;
  unseeded: boolean;
  resumingSetupChecks?: boolean;
  seedPath: SeedPath | null;
  dismissRestore: () => boolean;
  closeFirmwareHandover: () => void;
}>;

/** Every way out of the Funnel: the back button, the close buttons and the quit confirmation. */
export function useFunnelLeave({
  navigation,
  onboarding,
  trackAbort,
  confirmsQuit,
  unseeded,
  resumingSetupChecks = false,
  seedPath,
  dismissRestore,
  closeFirmwareHandover,
}: Input) {
  const allowLeave = useRef(false);

  const leave = useCallback(() => {
    allowLeave.current = true;
    trackAbort();
    onboarding.reset();
    navigation.goBack();
  }, [navigation, onboarding, trackAbort]);

  const leaveFinishedSetup = useCallback(() => {
    allowLeave.current = true;
    resetToPortfolio(navigation);
  }, [navigation]);

  const abortFirmwareReconnect = useCallback(() => {
    allowLeave.current = true;
    onboarding.abortFirmwareReconnect();
  }, [onboarding]);

  const isRebootingAfterFirmwareUpdate =
    onboarding.state === awaitingSessionAfterFirmwareUpdateState;
  const confirmReconnectExit =
    isRebootingAfterFirmwareUpdate && resumingSetupChecks && confirmsQuit;
  const canSendQuit = onboarding.liveDevice !== null || isRebootingAfterFirmwareUpdate;
  const sendQuit = useCallback(
    (event: { type: "QUIT" }) => {
      if (confirmReconnectExit) {
        abortFirmwareReconnect();
        return true;
      }
      return canSendQuit && onboarding.send(event);
    },
    [abortFirmwareReconnect, canSendQuit, confirmReconnectExit, onboarding],
  );

  const { quitConfirmationOpen, requestQuit, continueSetup, leaveWithoutSaving, quitMachine } =
    useFunnelQuitCore({
      state: onboarding.state,
      confirmsQuit,
      send: sendQuit,
      closeFirmwareHandover,
      onLeaveFinished: leaveFinishedSetup,
      onFallbackLeave: leave,
    });

  const toggleQuitConfirmation = quitConfirmationOpen ? continueSetup : requestQuit;
  const leaveFirmwareReconnect = confirmReconnectExit
    ? toggleQuitConfirmation
    : abortFirmwareReconnect;

  const quitOrLeave = useCallback(() => {
    quitOrLeaveSession({
      allowLeave: allowLeave.current,
      state: onboarding.state,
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
