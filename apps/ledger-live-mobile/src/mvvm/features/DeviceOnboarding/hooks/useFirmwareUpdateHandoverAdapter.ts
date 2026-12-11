import { useCallback, useMemo, useRef } from "react";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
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

type UseFirmwareUpdateHandoverInput = {
  device: Device | null;
  isDeviceOnboarded: boolean;
  machineState: string | null;
  currentSessionId: string | null;
  send: (event: HostOnboardingEvent) => void;
  onReconnectRequired: (result: { updated?: boolean }) => void;
};

type BaseNavigation = NativeStackNavigationProp<
  BaseNavigatorStackParamList,
  keyof BaseNavigatorStackParamList,
  typeof BASE_NAVIGATOR_ID
>;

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
  send,
  onReconnectRequired,
}: UseFirmwareUpdateHandoverInput) {
  const navigation = useNavigation<BaseNavigation>();
  const baseNavigation = navigation.getParent<BaseNavigation>(BASE_NAVIGATOR_ID) ?? navigation;
  const delegated = isFirmwareUpdateDelegated(machineState);
  const returnRef = useRef<FirmwareUpdateFlowHandlers | null>(null);

  const { state } = useGetLatestAvailableFirmware({
    deviceId: device?.deviceId ?? "",
    deviceName: device?.deviceName ?? null,
    isHookEnabled: delegated && device !== null,
  });
  const { deviceInfo, firmwareUpdateContext, status } = state;
  const latestFirmware = useMemo(
    () => toLatestFirmware(status, deviceInfo, firmwareUpdateContext),
    [deviceInfo, firmwareUpdateContext, status],
  );

  const openFirmwareUpdate = useCallback(
    (update: MobileFirmwareUpdate, handlers: FirmwareUpdateFlowHandlers) => {
      if (!device) return;
      returnRef.current = handlers;
      baseNavigation.push(ScreenName.FirmwareUpdate, {
        device,
        deviceInfo: update.deviceInfo,
        firmwareUpdateContext: update.firmwareUpdateContext,
        onBackFromUpdate: (updateStep?: string) =>
          handlers.onLeaveUpdateFlow({ updated: updateStep === "completed" }, () =>
            baseNavigation.goBack(),
          ),
        isBeforeOnboarding: true,
        isDeviceOnboarded,
      });
    },
    [baseNavigation, device, isDeviceOnboarded],
  );

  useFocusEffect(
    useCallback(() => {
      returnRef.current?.onRefocus();
    }, []),
  );

  return useFirmwareUpdateHandover({
    machineState,
    currentSessionId,
    hasDevice: device !== null,
    latestFirmware,
    openFirmwareUpdate,
    send,
    onReconnectRequired,
  });
}
