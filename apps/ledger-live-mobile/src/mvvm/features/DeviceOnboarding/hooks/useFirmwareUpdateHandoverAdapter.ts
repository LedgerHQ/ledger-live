import { useCallback, useMemo, useRef } from "react";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { clearOsUpdates, selectOsUpdates, setOsUpdates } from "@domain/entity-device-os-update";
import {
  isFirmwareUpdateDelegated,
  useFirmwareUpdateHandover,
  type FirmwareUpdateFlowHandlers,
  type HostOnboardingEvent,
  type LatestFirmware,
} from "@features/platform-device-onboarding";
import { useGetLatestAvailableFirmware } from "@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { BASE_NAVIGATOR_ID, ScreenName } from "~/const";
import { useDispatch, useStore } from "~/context/hooks";
import type { DeviceOnboardingNavigatorParamList } from "../navigation/types";
import { useOnboardingOsUpdateEnabled } from "./DeviceOnboardingProvider";
import { useOnboardingOsUpdatePath, type UpdatePath } from "./useOnboardingOsUpdatePath";

type UseFirmwareUpdateHandoverInput = {
  device: Device | null;
  isDeviceOnboarded: boolean;
  machineState: string | null;
  currentSessionId: string | null;
  offerSessionId?: string;
  osVersionFrom?: string;
  send: (event: HostOnboardingEvent) => void;
  onReconnectRequired: (result: { updated?: boolean }) => void;
};

type OnboardingNavigation = NativeStackNavigationProp<
  DeviceOnboardingNavigatorParamList,
  ScreenName.DeviceOnboardingFunnel,
  typeof BASE_NAVIGATOR_ID
>;
type BaseNavigation = NativeStackNavigationProp<BaseNavigatorStackParamList>;

type FirmwareAvailable = ReturnType<typeof useGetLatestAvailableFirmware>["state"];

type MobileFirmwareUpdate = Required<
  Pick<FirmwareAvailable, "deviceInfo" | "firmwareUpdateContext">
>;

function toLatestFirmware(
  status: FirmwareAvailable["status"],
  deviceInfo: FirmwareAvailable["deviceInfo"],
  firmwareUpdateContext: FirmwareAvailable["firmwareUpdateContext"],
): LatestFirmware<MobileFirmwareUpdate> {
  if (status === "idle" || status === "ongoing") return { status: "pending" };
  if (status === "available-firmware" && deviceInfo && firmwareUpdateContext) {
    return { status: "available", update: { deviceInfo, firmwareUpdateContext } };
  }
  if (status === "error" || status === "no-available-firmware") return { status: "unavailable" };
  return { status: "pending" };
}

export function useFirmwareUpdateHandoverAdapter({
  device,
  isDeviceOnboarded,
  machineState,
  currentSessionId,
  offerSessionId,
  osVersionFrom,
  send,
  onReconnectRequired,
}: UseFirmwareUpdateHandoverInput) {
  const navigation = useNavigation<OnboardingNavigation>();
  const delegated = isFirmwareUpdateDelegated(machineState);
  const returnRef = useRef<(() => void) | null>(null);
  const dispatch = useDispatch();
  const store = useStore();
  const osUpdateEnabled = useOnboardingOsUpdateEnabled();
  const { path, unlockRequired } = useOnboardingOsUpdatePath(
    osUpdateEnabled && delegated,
    currentSessionId === offerSessionId ? currentSessionId : null,
  );

  const { state } = useGetLatestAvailableFirmware({
    deviceId: device?.deviceId ?? "",
    deviceName: device?.deviceName ?? null,
    isHookEnabled: !osUpdateEnabled && delegated && device !== null,
  });
  const { deviceInfo, firmwareUpdateContext, status } = state;
  const latestFirmware = useMemo(
    () => toLatestFirmware(status, deviceInfo, firmwareUpdateContext),
    [deviceInfo, firmwareUpdateContext, status],
  );

  const openFirmwareUpdate = useCallback(
    (update: MobileFirmwareUpdate | UpdatePath, handlers: FirmwareUpdateFlowHandlers) => {
      if (!device) return;
      if ("osUpdates" in update) {
        dispatch(setOsUpdates(update.osUpdates));
        const isCurrentPath = () => selectOsUpdates(store.getState()) === update.osUpdates;
        const clearPath = () => {
          if (isCurrentPath()) dispatch(clearOsUpdates());
        };
        const onRefocus = () => {
          clearPath();
          handlers.onRefocus();
        };
        returnRef.current = onRefocus;
        navigation.push(ScreenName.DeviceOnboardingOsUpdate, {
          device,
          isCurrentPath,
          onboarding: {
            sessionId: update.sessionId,
            phase: isDeviceOnboarded ? "afterSetup" : "beforeSetup",
            osVersionFrom,
          },
          onBackFromUpdate: step => {
            if (returnRef.current !== onRefocus) return;
            returnRef.current = null;
            handlers.onLeaveUpdateFlow({ updated: step === "completed" }, () => {
              clearPath();
              navigation.goBack();
            });
          },
        });
        return;
      }
      returnRef.current = handlers.onRefocus;
      const parent = navigation.getParent<BaseNavigation | undefined>(BASE_NAVIGATOR_ID);
      const params = {
        device,
        deviceInfo: update.deviceInfo,
        firmwareUpdateContext: update.firmwareUpdateContext,
        onBackFromUpdate: (updateStep?: string) =>
          handlers.onLeaveUpdateFlow({ updated: updateStep === "completed" }, () =>
            (parent ?? navigation).goBack(),
          ),
        isBeforeOnboarding: true,
        isDeviceOnboarded,
      };
      if (parent) parent.push(ScreenName.FirmwareUpdate, params);
      else navigation.push(ScreenName.FirmwareUpdate, params);
    },
    [device, dispatch, isDeviceOnboarded, navigation, osVersionFrom, store],
  );

  useFocusEffect(
    useCallback(() => {
      const onRefocus = returnRef.current;
      returnRef.current = null;
      onRefocus?.();
    }, []),
  );

  const { close } = useFirmwareUpdateHandover<MobileFirmwareUpdate | UpdatePath>({
    machineState,
    currentSessionId,
    hasDevice: device !== null,
    latestFirmware: osUpdateEnabled ? path : latestFirmware,
    openFirmwareUpdate,
    send,
    onReconnectRequired,
  });
  return { close, unlockRequired };
}
