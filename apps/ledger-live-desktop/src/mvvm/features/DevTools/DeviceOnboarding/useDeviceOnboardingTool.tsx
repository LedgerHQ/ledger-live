import React, { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useFeature } from "@features/platform-feature-flags";
import type { DevToolsConfig } from "@devtools/shell";
import { useDeviceOnboardingToolProps, useDeviceOnboardingToolState } from "@devtools/bindings";
import {
  useDeviceOnboardingRun,
  type OnboardingInspectionEvent,
} from "@features/platform-device-onboarding";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { useDeviceOnboardingRunHost } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { createDeviceOnboardingConnector } from "LLD/features/DeviceOnboarding/utils/deviceConnector";
import { DeviceOnboardingUpdateDialogs } from "LLD/features/DeviceOnboarding/components/DeviceOnboardingUpdateDialogs";
import {
  createDeviceOnboardingPorts,
  releaseUnopenedConnection,
} from "LLD/features/DeviceOnboarding/utils/ports";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import { useDeviceOnboardingFeatureFlag } from "./useDeviceOnboardingFeatureFlag";
import { useForgetDevices } from "./useForgetDevices";

type DeviceOnboardingToolProps = Extract<
  DevToolsConfig[number],
  { id: "device-onboarding" }
>["config"];

const leaveOnboarding = () => undefined;

/** The device session, watched by the devtool from the actor's creation. */
export function useDeviceOnboardingToolSession() {
  // The tool state reads the session's refs, and the session needs the tool state's observer:
  // a stable forwarder breaks the cycle. The actor is only created after a render.
  const inspectRef = useRef<(event: OnboardingInspectionEvent) => void>(() => undefined);
  const inspect = useCallback((event: OnboardingInspectionEvent) => inspectRef.current(event), []);
  const dmk = useMemo(() => getDeviceManagementKit(), []);
  const isMockServerEnabled = isMockServerTransportEnabled();
  const connector = useMemo(
    () => createDeviceOnboardingConnector({ isMockServerEnabled }),
    [isMockServerEnabled],
  );
  const params = useFeature("deviceOnboarding")?.params;
  const flags = useMemo(
    () => ({
      offerSync: params?.offerLedgerSync ?? false,
      connectSeededDevice: params?.connectSeededDevice ?? false,
      connectUnseededDevice: params?.connectUnseededDevice ?? false,
    }),
    [params],
  );
  const session = useDeviceOnboardingRun({
    dmk,
    connector,
    createPorts: createDeviceOnboardingPorts,
    releaseRejectedConnection: releaseUnopenedConnection,
    leaveOnboarding,
    flags,
    inspect,
  });
  const host = useDeviceOnboardingRunHost(session, connector);
  const toolState = useDeviceOnboardingToolState({
    snapshot: session.snapshot,
    portsRef: session.portsRef,
  });
  useLayoutEffect(() => {
    inspectRef.current = toolState.inspect;
  }, [toolState.inspect]);
  return { session, toolState, host };
}

export function useDeviceOnboardingTool(): DeviceOnboardingToolProps {
  const { session, toolState, host } = useDeviceOnboardingToolSession();
  const featureFlag = useDeviceOnboardingFeatureFlag();
  const forgetDevices = useForgetDevices();
  const props = useDeviceOnboardingToolProps({ session, toolState, featureFlag, forgetDevices });
  // The run waits on the allow manager and the apps restore, so the tool mounts them.
  const updateDialogs = (
    <DeviceOnboardingUpdateDialogs
      sessionDevice={host.sessionDevice}
      updateFlow={host.updateFlow}
    />
  );
  return { ...props, updateDialogs };
}
