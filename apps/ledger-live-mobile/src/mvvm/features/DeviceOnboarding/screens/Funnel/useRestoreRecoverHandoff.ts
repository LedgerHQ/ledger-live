import { useCallback, useEffect, useRef } from "react";
import { type Device } from "@ledgerhq/live-common/hw/actions/types";
import { type NavigationProp, type ParamListBase } from "@react-navigation/native";
import { NavigatorName, ScreenName } from "~/const";
import { type DeviceOnboardingSession } from "LLM/features/DeviceOnboarding/hooks/useDeviceOnboarding";

export function useRestoreRecoverHandoff({
  focused,
  liveDevice,
  navigation,
  pollingPaused,
  protectId,
  restoreShown,
  send,
  state,
}: Readonly<{
  focused: boolean;
  liveDevice: Device | null;
  navigation: NavigationProp<ParamListBase>;
  pollingPaused: boolean;
  protectId: string;
  /** False once the user closed the restore screen, even if the machine is still on that step. */
  restoreShown: () => boolean;
  send: DeviceOnboardingSession["send"];
  state: DeviceOnboardingSession["state"];
}>): () => void {
  const openingRecover = useRef(false);
  const awaitingPollingResume = useRef(false);
  const continueRestore = useCallback(() => {
    openingRecover.current = true;
    send({ type: "PAUSE_POLLING" });
  }, [send]);

  useEffect(() => {
    if (!openingRecover.current || !pollingPaused) return;
    openingRecover.current = false;
    if (state !== "deviceSetup.restoreRecover" || !restoreShown()) {
      send({ type: "RESUME_POLLING" });
      return;
    }
    awaitingPollingResume.current = true;
    navigation.navigate(NavigatorName.Base, {
      screen: ScreenName.DeviceOnboardingRecover,
      params: {
        platform: protectId,
        device: liveDevice ?? undefined,
        redirectTo: "restore",
      },
    });
  }, [liveDevice, navigation, pollingPaused, protectId, restoreShown, send, state]);

  useEffect(() => {
    if (!focused || !awaitingPollingResume.current) return;
    awaitingPollingResume.current = false;
    send({ type: "RESUME_POLLING" });
  }, [focused, send]);

  return continueRestore;
}
