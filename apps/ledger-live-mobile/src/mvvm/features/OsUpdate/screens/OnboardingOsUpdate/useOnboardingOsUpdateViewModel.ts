import { useCallback, useEffect, useMemo, useRef } from "react";
import { BackHandler } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { SyncOnboardingStackParamList } from "~/components/RootNavigator/types/SyncOnboardingNavigator";
import type { DeviceOnboardingNavigatorParamList } from "LLM/features/DeviceOnboarding/navigation/types";
import type { ScreenName } from "~/const";
import { useLockAncestorSwipes } from "../../hooks/useLockAncestorSwipes";
import { toDmkDevice, toOsUpdateDevice } from "../../ports/osUpdateDevice";
import { useOsUpdatePortsAdapter } from "../../ports/useOsUpdatePortsAdapter";

type SyncParams = SyncOnboardingStackParamList[ScreenName.SyncOnboardingOsUpdate];
type DeviceParams = DeviceOnboardingNavigatorParamList[ScreenName.DeviceOnboardingOsUpdate];

export type OnboardingOsUpdateProps = {
  route: { params: SyncParams | DeviceParams };
};

export function useOnboardingOsUpdateViewModel({ route }: OnboardingOsUpdateProps) {
  const { device: routeDevice, onBackFromUpdate } = route.params;
  const mode = "mode" in route.params ? route.params.mode : undefined;
  const onboarding = "onboarding" in route.params ? route.params.onboarding : undefined;
  const isCurrentPath = "isCurrentPath" in route.params ? route.params.isCurrentPath : undefined;
  const ports = useOsUpdatePortsAdapter();
  const device = useMemo(() => toOsUpdateDevice(toDmkDevice(routeDevice)), [routeDevice]);

  const updateCompleted = useRef(false);
  const onCompleted = useCallback(() => {
    updateCompleted.current = mode === undefined;
  }, [mode]);
  const onClose = useCallback(() => onBackFromUpdate("start"), [onBackFromUpdate]);
  const onReconnect = useCallback(() => {
    onBackFromUpdate(updateCompleted.current ? "completed" : "start");
  }, [onBackFromUpdate]);

  useLockAncestorSwipes(onboarding === undefined);

  // A mode starts the flow at once, which blocks Back itself: this handler would run first.
  useFocusEffect(
    useCallback(() => {
      if (mode) return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        onClose();
        return true;
      });
      return () => subscription.remove();
    }, [mode, onClose]),
  );

  useEffect(() => {
    if (!ports) onClose();
  }, [ports, onClose]);

  return { ports, device, mode, onboarding, isCurrentPath, onClose, onCompleted, onReconnect };
}
