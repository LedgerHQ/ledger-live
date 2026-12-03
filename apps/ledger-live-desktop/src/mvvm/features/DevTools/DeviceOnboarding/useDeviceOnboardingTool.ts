import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import type { DevToolsConfig } from "@devtools/shell";
import { useDeviceOnboardingToolProps, useDeviceOnboardingToolState } from "@devtools/bindings";
import {
  useDeviceOnboardingRun,
  type OnboardingInspectionEvent,
} from "@features/platform-device-onboarding";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { useResumeAfterReconnect } from "LLD/features/DeviceOnboarding/hooks/useResumeAfterReconnect";
import { useFirmwareUpdateHandoverAdapter } from "LLD/features/DeviceOnboarding/hooks/useFirmwareUpdateHandoverAdapter";
import { createDeviceOnboardingConnector } from "LLD/features/DeviceOnboarding/utils/deviceConnector";
import { createDeviceOnboardingPorts } from "LLD/features/DeviceOnboarding/utils/ports";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";

type DeviceOnboardingToolProps = Extract<
  DevToolsConfig[number],
  { id: "device-onboarding" }
>["config"];

const flags = { offerSync: false };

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
  const session = useDeviceOnboardingRun({
    dmk,
    connector,
    createPorts: createDeviceOnboardingPorts,
    leaveOnboarding,
    flags,
    inspect,
  });
  useFirmwareUpdateHandoverAdapter({
    device: session.liveDevice,
    machineState: session.state,
    currentSessionId: session.device?.sessionId ?? null,
    send: session.send,
    onReconnectRequired: session.reconnectAfterUpdate,
  });
  useResumeAfterReconnect({
    machineState: session.state,
    hasSession: session.device !== null,
    send: session.send,
  });
  const toolState = useDeviceOnboardingToolState({
    snapshot: session.snapshot,
    portsRef: session.portsRef,
  });
  useLayoutEffect(() => {
    inspectRef.current = toolState.inspect;
  }, [toolState.inspect]);
  return { session, toolState };
}

export function useDeviceOnboardingTool(): DeviceOnboardingToolProps {
  const { session, toolState } = useDeviceOnboardingToolSession();
  return useDeviceOnboardingToolProps({ session, toolState });
}
