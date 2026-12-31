import { useCallback, useEffect, useMemo, useState } from "react";
import { combineLatest, defer, map, of, skipWhile, timeout } from "rxjs";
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
import { createRunBackupStorage } from "../utils/createRunBackupStorage";

export type OsUpdateOffer = Pick<
  DeviceOnboardingContext,
  "dmk" | "sessionId" | "deviceId" | "deviceModelId" | "firmwareVersion" | "isOnboarded"
>;

type Blocked = "multipleDevices" | "unsupported";
export type DesktopOsUpdateFlow =
  | { readonly phase: "blocked"; readonly reason: Blocked; readonly onClose: () => void }
  | { readonly phase: "unlock"; readonly onClose: () => void }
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
      const discovered = dmk.listenToAvailableDevices({ transport: selected.transport }).pipe(
        map(devices => devices.filter(device => device.deviceModel.model === deviceModelId)),
        skipWhile(sameModel => sameModel.length === 0),
      );
      return combineLatest([discovered, dmk.listenToConnectedDevices()]).pipe(
        timeout({ first: reconnectTimeoutMs }),
        map(([sameModel, sessions]): UsbTarget => {
          if (!sameModel.length || !sessions.some(device => device.sessionId === sessionId)) {
            return "unavailable";
          }
          const otherSession = sessions.some(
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

function toLatestFirmware(
  offer: OsUpdateOffer | undefined,
  osUpdates: OsUpdateOnboarding["osUpdates"] | null,
): LatestFirmware<OsUpdateOnboarding> {
  if (osUpdates === null) return { status: "pending" };
  if (!offer || osUpdates.length === 0) return { status: "unavailable" };
  return {
    status: "available",
    update: {
      sessionId: offer.sessionId,
      phase: offer.isOnboarded ? "afterSetup" : "beforeSetup",
      osVersionFrom: offer.firmwareVersion ?? undefined,
      osUpdates,
    },
  };
}

function useOsUpdatePreflight(offer: OsUpdateOffer | undefined, shouldResolve: boolean) {
  const target = useUsbTarget(offer);
  const [unlockDismissed, setUnlockDismissed] = useState(false);
  if (!offer && unlockDismissed) setUnlockDismissed(false);

  // Cancel before handing back control: DMK can emit LOCKED as the request is cancelled.
  const { osUpdates, unlockRequired } = useResolveOsUpdatesForSession({
    enabled: shouldResolve && !unlockDismissed && (target === "ready" || target === "unavailable"),
    dmk: offer?.dmk,
    sessionId: target === "ready" && offer ? offer.sessionId : null,
    unlockTimeout: DEFAULT_UNLOCK_TIMEOUT_MS,
  });
  const blocked: Blocked | null =
    target === "multipleDevices" || target === "unsupported" ? target : null;
  const latestFirmware: LatestFirmware<OsUpdateOnboarding> = unlockDismissed
    ? { status: "unlockDismissed" }
    : toLatestFirmware(offer, osUpdates);
  return {
    latestFirmware,
    blocked,
    dismissUnlock: unlockRequired ? () => setUnlockDismissed(true) : null,
    unavailable: target === "unavailable",
  };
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
  const runDeviceId = offer?.deviceId;
  const runBackup = useMemo(
    () => (runDeviceId === undefined ? undefined : createRunBackupStorage()),
    [runDeviceId],
  );
  const selected = enabled && !started && offer?.sessionId === currentSessionId ? offer : undefined;
  const { latestFirmware, blocked, dismissUnlock, unavailable } = useOsUpdatePreflight(
    selected,
    enabled && !active,
  );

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
        backupStorage: onboarding.phase === "beforeSetup" ? runBackup : undefined,
        onStart: () => setStarted(true),
        onLeave: updated => handlers.onLeaveUpdateFlow({ updated }),
      });
    },
    [device, runBackup],
  );

  const lostTarget = enabled && active && !started && unavailable;
  function getFlow(onClose: () => void): DesktopOsUpdateFlow | null {
    if (blocked) return { phase: "blocked", reason: blocked, onClose };
    if (enabled && active && !lostTarget) return { phase: "osUpdate", props: active };
    if (dismissUnlock) return { phase: "unlock", onClose: dismissUnlock };
    return null;
  }
  return { latestFirmware, open, getFlow, onTargetLost: lostTarget ? active.onLeave : null };
}
