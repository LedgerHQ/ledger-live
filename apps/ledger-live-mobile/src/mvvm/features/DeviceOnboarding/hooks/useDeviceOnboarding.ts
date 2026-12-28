import { useCallback, useEffect, useMemo, useRef } from "react";
import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import {
  isExitDeferredToHost,
  useDeviceOnboardingRun,
  type DeviceOnboardingContext,
  type DeviceOnboardingConnection,
  type DeviceOnboardingExitReason,
  type OnboardingInspectionEvent,
  type OnboardingRun,
} from "@features/platform-device-onboarding";
import { useFeature } from "@features/platform-feature-flags";
import { flagRegistry } from "@shared/feature-flags";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceConnectionResult, KnownDevice } from "@ledgerhq/live-dmk-shared";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { useSelector } from "~/context/hooks";
import { useKeepScreenAwake } from "~/hooks/useKeepScreenAwake";
import { isMockServerEnabledSelector } from "~/reducers/settings";
import { useLeaveOnboarding } from "./useLeaveOnboarding";
import {
  createDeviceOnboardingConnector,
  toOnboardingConnection,
} from "LLM/features/DeviceOnboarding/utils/deviceConnector";
import { createDeviceOnboardingPorts } from "LLM/features/DeviceOnboarding/utils/ports";
import type { SeededResult } from "@features/platform-device-onboarding-analytics";

type UseDeviceOnboardingInput = {
  dmk: DeviceManagementKit | null;
  knownDevices: KnownDevice[];
  offerSync: boolean;
  navigateOnExit?: boolean;
  wasReadOnlyAtEntry?: boolean;
  getNavigation?: () => NavigationProp<ParamListBase> | null;
  /**
   * Runs right before the exit navigates, so the host can stop blocking back. Returns the seeded
   * result that the Sync offer screen needs.
   */
  onLeave?: (
    reason: DeviceOnboardingExitReason,
    context: DeviceOnboardingContext,
  ) => SeededResult | null | void;
  /** Watches every machine update from the actor's creation. The funnel passes none. */
  inspect?: (event: OnboardingInspectionEvent) => void;
};

const defaultFlagParams = flagRegistry.deviceOnboarding.parse(undefined).params;

export type DeviceOnboardingSession = Omit<OnboardingRun<Device>, "adopt"> & {
  adopt: (result: DeviceConnectionResult) => void;
};

function createPorts(connection: DeviceOnboardingConnection<Device>) {
  return createDeviceOnboardingPorts({
    dmk: connection.dmk,
    sessionId: connection.sessionId,
    wired: connection.device.wired,
  });
}

// Mobile opens every connection it adopts, so a rejected one is disconnected as it was.
async function releaseRejectedConnection(connection: DeviceOnboardingConnection<Device>) {
  await connection.dmk.disconnect({ sessionId: connection.sessionId }).catch(() => undefined);
}

export function useDeviceOnboarding({
  dmk,
  knownDevices,
  offerSync,
  navigateOnExit = true,
  wasReadOnlyAtEntry = false,
  onLeave,
  inspect,
  getNavigation,
}: UseDeviceOnboardingInput): DeviceOnboardingSession {
  const isMockServerEnabled = useSelector(isMockServerEnabledSelector);
  const feature = useFeature("deviceOnboarding");
  // A saved value can predate a new param, so the param falls back to its default.
  const flagParams = { ...defaultFlagParams, ...feature?.params };
  const connectUnseededDevice = Boolean(feature?.enabled && flagParams.connectUnseededDevice);
  const connectSeededDevice = Boolean(feature?.enabled && flagParams.connectSeededDevice);

  const connector = useMemo(
    () => createDeviceOnboardingConnector({ dmk, knownDevices, isMockServerEnabled }),
    [dmk, knownDevices, isMockServerEnabled],
  );
  const leaveRef = useRef<ReturnType<typeof useLeaveOnboarding> | null>(null);

  const run = useDeviceOnboardingRun<Device>({
    dmk,
    connector,
    createPorts,
    releaseRejectedConnection,
    flags: { offerSync, connectUnseededDevice, connectSeededDevice },
    inspect,
    leaveOnboarding: (reason, context) => {
      const seededResult = isExitDeferredToHost(reason, context)
        ? null
        : onLeave?.(reason, context);
      leaveRef.current?.(reason, context, seededResult ?? null);
    },
  });

  const leave = useLeaveOnboarding({
    device: run.liveDevice,
    navigateOnExit,
    wasReadOnlyAtEntry,
    getNavigation,
  });
  useEffect(() => {
    leaveRef.current = leave;
  });

  useKeepScreenAwake(run.status === "connecting" || run.status === "running");

  const { adopt: adoptConnection } = run;
  const adopt = useCallback(
    (result: DeviceConnectionResult) => adoptConnection(toOnboardingConnection(result)),
    [adoptConnection],
  );

  return { ...run, adopt };
}
