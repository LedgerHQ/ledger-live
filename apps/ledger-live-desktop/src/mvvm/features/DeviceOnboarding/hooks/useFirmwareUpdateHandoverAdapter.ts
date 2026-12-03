import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import manager from "@ledgerhq/live-common/manager/index";
import { useGetLatestAvailableFirmware } from "@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  isFirmwareUpdateDelegated,
  useFirmwareUpdateHandover,
  type FirmwareUpdateFlowHandlers,
  type HostOnboardingEvent,
  type LatestFirmware,
} from "@features/platform-device-onboarding";
import { setDrawer } from "~/renderer/drawers/Provider";
import { useKeepScreenAwake } from "~/renderer/hooks/useKeepScreenAwake";
import UpdateFirmwareModal from "~/renderer/modals/UpdateFirmwareModal";
import { initialStepId } from "~/renderer/screens/manager/FirmwareUpdate";

type UseFirmwareUpdateHandoverInput = {
  device: Device | null;
  machineState: string | null;
  currentSessionId: string | null;
  send: (event: HostOnboardingEvent) => void;
  onReconnectRequired: (result: { updated?: boolean }) => void;
};

type FirmwareAvailable = ReturnType<typeof useGetLatestAvailableFirmware>["state"];

type DesktopFirmwareUpdate = {
  deviceInfo: NonNullable<FirmwareAvailable["deviceInfo"]>;
  firmwareUpdateContext: NonNullable<FirmwareAvailable["firmwareUpdateContext"]>;
};

function toLatestFirmware(
  status: FirmwareAvailable["status"],
  deviceInfo: FirmwareAvailable["deviceInfo"],
  firmwareUpdateContext: FirmwareAvailable["firmwareUpdateContext"],
): LatestFirmware<DesktopFirmwareUpdate> {
  if (status === "available-firmware" && deviceInfo && firmwareUpdateContext) {
    return { status: "available", update: { deviceInfo, firmwareUpdateContext } };
  }
  if (status === "error" || status === "no-available-firmware") return { status: "unavailable" };
  return { status: "pending" };
}

export function useFirmwareUpdateHandoverAdapter({
  device,
  machineState,
  currentSessionId,
  send,
  onReconnectRequired,
}: UseFirmwareUpdateHandoverInput) {
  const delegated = isFirmwareUpdateDelegated(machineState);
  const ownsDrawerRef = useRef(false);
  const generationRef = useRef(0);
  const [drawerOpened, setDrawerOpened] = useState(false);
  const [trackedDelegated, setTrackedDelegated] = useState(delegated);
  const [holdingDrawer, setHoldingDrawer] = useState(false);
  useKeepScreenAwake(holdingDrawer);

  if (delegated !== trackedDelegated) {
    setTrackedDelegated(delegated);
    setDrawerOpened(false);
    if (!delegated) setHoldingDrawer(false);
  }

  const {
    state: { deviceInfo, firmwareUpdateContext, status },
  } = useGetLatestAvailableFirmware({
    deviceId: device?.deviceId ?? "",
    deviceName: device?.deviceName ?? null,
    isHookEnabled: delegated && device !== null && !drawerOpened,
  });
  const latestFirmware = useMemo(
    () => toLatestFirmware(status, deviceInfo, firmwareUpdateContext),
    [deviceInfo, firmwareUpdateContext, status],
  );

  const dismissDrawer = useCallback(() => {
    if (!ownsDrawerRef.current) return;
    ownsDrawerRef.current = false;
    setHoldingDrawer(false);
    setDrawer();
  }, []);

  const releaseDrawer = useCallback(() => {
    generationRef.current += 1;
    dismissDrawer();
  }, [dismissDrawer]);

  const openFirmwareUpdate = useCallback(
    (update: DesktopFirmwareUpdate, handlers: FirmwareUpdateFlowHandlers) => {
      if (!device) return;
      const generation = generationRef.current;
      let completed = false;
      const leaveUpdateFlow = () => {
        if (generation !== generationRef.current) return;
        handlers.onLeaveUpdateFlow({ updated: completed }, dismissDrawer);
      };
      ownsDrawerRef.current = true;
      setDrawerOpened(true);
      setHoldingDrawer(true);
      setDrawer(
        UpdateFirmwareModal,
        {
          withAppsToReinstall: false,
          withResetStep: manager.firmwareUpdateNeedsLegacyBlueResetInstructions(
            update.deviceInfo,
            device.modelId,
          ),
          onDrawerClose: leaveUpdateFlow,
          onRequestClose: leaveUpdateFlow,
          firmware: update.firmwareUpdateContext,
          stepId: initialStepId({ deviceInfo: update.deviceInfo, device }),
          deviceModelId: device.modelId,
          deviceInfo: update.deviceInfo,
          device,
          installed: [],
          setFirmwareUpdateCompleted: (isCompleted: boolean) => {
            completed = isCompleted;
          },
        },
        {
          preventBackdropClick: true,
          forceDisableFocusTrap: true,
          withPaddingTop: false,
          onRequestClose: undefined,
        },
      );
    },
    [device, dismissDrawer],
  );

  useEffect(() => {
    if (!delegated) releaseDrawer();
  }, [delegated, releaseDrawer]);

  useEffect(() => releaseDrawer, [releaseDrawer]);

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
