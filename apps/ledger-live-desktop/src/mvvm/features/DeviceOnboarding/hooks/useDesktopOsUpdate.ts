import { useCallback, useEffect, useState } from "react";
import { defer, map, of, skipWhile, timeout } from "rxjs";
import { DEFAULT_UNLOCK_TIMEOUT_MS } from "@ledgerhq/device-management-kit";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { reconnectTimeoutMs } from "@features/flow-device-onboarding";
import type { OsUpdateOnboarding } from "@features/flow-device-os-update";
import type {
  DeviceOnboardingContext,
  FirmwareUpdateFlowHandlers,
  LatestFirmware,
} from "@features/platform-device-onboarding";
import {
  isUsbUpdateSupported,
  useResolveOsUpdatesForSession,
} from "@features/platform-device-os-update";
import type { OnboardingOsUpdateProps } from "LLD/features/OsUpdate/screens/OnboardingOsUpdate/useOnboardingOsUpdateViewModel";

export type OsUpdateOffer = Pick<
  DeviceOnboardingContext,
  "dmk" | "sessionId" | "deviceModelId" | "firmwareVersion" | "isOnboarded"
>;

type Blocked = "multipleDevices" | "unsupported";
export type DesktopOsUpdateFlow =
  | { readonly phase: "blocked"; readonly reason: Blocked; readonly onClose: () => void }
  | { phase: "unlock" }
  | { phase: "osUpdate"; props: OnboardingOsUpdateProps };

type UsbTarget = "checking" | "ready" | "unavailable" | Blocked;

function useUsbTarget(offer: OsUpdateOffer | undefined): UsbTarget {
  const { dmk, sessionId, deviceModelId, firmwareVersion } = offer ?? {};
  const [target, setTarget] = useState<UsbTarget>("checking");
  const supported =
    deviceModelId && firmwareVersion && isUsbUpdateSupported(deviceModelId, firmwareVersion);
  useEffect(() => {
    if (!dmk || !sessionId || !supported) return;
    const subscription = defer(() => {
      const selected = dmk.getConnectedDevice({ sessionId });
      if (
        selected.sessionId !== sessionId ||
        selected.modelId !== deviceModelId ||
        selected.type !== "USB"
      ) {
        return of<UsbTarget>("unavailable");
      }
      return dmk.listenToAvailableDevices({ transport: selected.transport }).pipe(
        map(devices => devices.filter(device => device.deviceModel.model === deviceModelId)),
        skipWhile(sameModel => sameModel.length === 0),
        timeout({ first: reconnectTimeoutMs }),
        map((sameModel): UsbTarget => {
          if (!sameModel.length) return "unavailable";
          const otherSession = dmk
            .listConnectedDevices()
            .some(
              device =>
                device.type === "USB" &&
                device.modelId === deviceModelId &&
                device.sessionId !== sessionId,
            );
          return sameModel.length > 1 || otherSession ? "multipleDevices" : "ready";
        }),
      );
    }).subscribe({
      next: setTarget,
      error: () => setTarget("unavailable"),
    });
    return () => {
      subscription.unsubscribe();
      setTarget("checking");
    };
  }, [dmk, sessionId, deviceModelId, supported]);
  if (!dmk || !sessionId || !firmwareVersion) return "unavailable";
  return supported ? target : "unsupported";
}

type Input = Readonly<{
  enabled: boolean;
  device: Device | null;
  currentSessionId: string | null;
  offer?: OsUpdateOffer;
}>;

export function useDesktopOsUpdate({ enabled, device, currentSessionId, offer }: Input) {
  const [active, setActive] = useState<OnboardingOsUpdateProps | null>(null);
  const [started, setStarted] = useState(false);
  const selected = enabled && offer?.sessionId === currentSessionId ? offer : undefined;
  const target = useUsbTarget(started ? undefined : selected);
  const { osUpdates, unlockRequired } = useResolveOsUpdatesForSession({
    enabled: enabled && !active && (target === "ready" || target === "unavailable"),
    dmk: selected?.dmk,
    sessionId: target === "ready" && selected ? selected.sessionId : null,
    unlockTimeout: DEFAULT_UNLOCK_TIMEOUT_MS,
  });

  if (!enabled && active) {
    setActive(null);
    setStarted(false);
  }

  const open = useCallback(
    (onboarding: OsUpdateOnboarding, handlers: FirmwareUpdateFlowHandlers) => {
      if (!device) return;
      setActive({
        device,
        onboarding,
        onStart: () => setStarted(true),
        onLeave: updated => handlers.onLeaveUpdateFlow({ updated }),
      });
    },
    [device],
  );

  let latestFirmware: LatestFirmware<OsUpdateOnboarding> = { status: "pending" };
  if (osUpdates !== null) {
    latestFirmware =
      selected && osUpdates.length
        ? {
            status: "available",
            update: {
              sessionId: selected.sessionId,
              phase: selected.isOnboarded ? "afterSetup" : "beforeSetup",
              osVersionFrom: selected.firmwareVersion ?? undefined,
              osUpdates,
            },
          }
        : { status: "unavailable" };
  }
  const blocked: Blocked | null =
    selected && !started && (target === "multipleDevices" || target === "unsupported")
      ? target
      : null;
  let flow: DesktopOsUpdateFlow | null = null;
  const lostTarget = enabled && active && !started && target === "unavailable";
  if (enabled && active && !lostTarget) flow = { phase: "osUpdate", props: active };
  else if (unlockRequired) flow = { phase: "unlock" };
  return { latestFirmware, open, flow, blocked, onTargetLost: lostTarget ? active.onLeave : null };
}
