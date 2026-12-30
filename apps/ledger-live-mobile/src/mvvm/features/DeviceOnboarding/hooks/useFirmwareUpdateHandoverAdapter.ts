import { useCallback, useMemo, useRef } from "react";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { OsUpdate } from "@domain/entity-device-os-update";
import { useResolveOsUpdatesForSession } from "@features/platform-device-os-update";
import { DEFAULT_UNLOCK_TIMEOUT_MS } from "@ledgerhq/device-management-kit";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-mobile";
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
import type { DeviceOnboardingNavigatorParamList } from "../navigation/types";
import { useOnboardingOsUpdateEnabled } from "./DeviceOnboardingProvider";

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

type UpdatePath = { sessionId: string; osUpdates: OsUpdate[] };

function toUpdatePath(
  sessionId: string | null,
  osUpdates: OsUpdate[] | null,
): LatestFirmware<UpdatePath> {
  if (osUpdates === null) return { status: "pending" };
  if (!sessionId || !osUpdates.length) return { status: "unavailable" };
  return { status: "available", update: { sessionId, osUpdates } };
}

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
  const returnRef = useRef<FirmwareUpdateFlowHandlers | null>(null);
  const osUpdateEnabled = useOnboardingOsUpdateEnabled();
  const dmk = useDeviceManagementKit();
  const sessionId = currentSessionId === offerSessionId ? currentSessionId : null;
  const { osUpdates, unlockRequired } = useResolveOsUpdatesForSession({
    enabled: osUpdateEnabled && delegated,
    dmk,
    sessionId,
    unlockTimeout: DEFAULT_UNLOCK_TIMEOUT_MS,
  });

  const { state } = useGetLatestAvailableFirmware({
    deviceId: device?.deviceId ?? "",
    deviceName: device?.deviceName ?? null,
    isHookEnabled: !osUpdateEnabled && delegated && device !== null,
  });
  const { deviceInfo, firmwareUpdateContext, status } = state;
  const latestFirmware = useMemo(
    () =>
      osUpdateEnabled
        ? toUpdatePath(sessionId, osUpdates)
        : toLatestFirmware(status, deviceInfo, firmwareUpdateContext),
    [osUpdateEnabled, sessionId, osUpdates, deviceInfo, firmwareUpdateContext, status],
  );

  const openFirmwareUpdate = useCallback(
    (update: MobileFirmwareUpdate | UpdatePath, handlers: FirmwareUpdateFlowHandlers) => {
      if (!device) return;
      returnRef.current = handlers;
      if ("osUpdates" in update) {
        navigation.push(ScreenName.DeviceOnboardingOsUpdate, {
          device,
          onboarding: {
            ...update,
            phase: isDeviceOnboarded ? "afterSetup" : "beforeSetup",
            osVersionFrom,
          },
          onBackFromUpdate: step => {
            if (returnRef.current !== handlers) return;
            returnRef.current = null;
            handlers.onLeaveUpdateFlow({ updated: step === "completed" }, () =>
              navigation.goBack(),
            );
          },
        });
        return;
      }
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
    [device, isDeviceOnboarded, navigation, osVersionFrom],
  );

  useFocusEffect(
    useCallback(() => {
      const handlers = returnRef.current;
      returnRef.current = null;
      handlers?.onRefocus();
    }, []),
  );

  const { close } = useFirmwareUpdateHandover<MobileFirmwareUpdate | UpdatePath>({
    machineState,
    currentSessionId,
    hasDevice: device !== null,
    latestFirmware,
    openFirmwareUpdate,
    send,
    onReconnectRequired,
  });
  return { close, unlockRequired };
}
