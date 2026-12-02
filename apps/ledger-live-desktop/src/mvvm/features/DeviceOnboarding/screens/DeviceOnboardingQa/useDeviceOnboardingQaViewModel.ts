import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import {
  useDeviceOnboardingRun,
  type DeviceOnboardingExitReason,
  type DeviceOnboardingLeave,
  type DeviceOnboardingStatus,
} from "@features/platform-device-onboarding";
import { useFeature } from "@features/platform-feature-flags";
import { flagRegistry } from "@shared/feature-flags";
import { useSelector } from "LLD/hooks/redux";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";
import { createDeviceOnboardingConnector } from "../../utils/deviceConnector";
import { createDeviceOnboardingPorts } from "../../utils/ports";

export type MachineInputKey = "offerSync" | "connectSeededDevice" | "connectUnseededDevice";

export type MachineInputs = Readonly<Record<MachineInputKey, boolean>>;

export type QaExit = Readonly<{
  reason: DeviceOnboardingExitReason;
  deviceModelId: string;
  sessionId: string;
}>;

export type QaFunnel = Readonly<{
  wasReadOnlyAtEntry: boolean;
}>;

export type DeviceOnboardingQaViewModel = Readonly<{
  machineInputs: MachineInputs;
  applyExits: boolean;
  exit: QaExit | null;
  funnel: QaFunnel | null;
  runStatus: DeviceOnboardingStatus;
  onToggleMachineInput: (key: MachineInputKey, value: boolean) => void;
  onToggleApplyExits: (value: boolean) => void;
  onStart: () => void;
  onCloseFunnel: () => void;
  onBack: () => void;
}>;

// A saved value can predate a new param, so every param starts from its default.
const defaultDeviceOnboardingParams = flagRegistry.deviceOnboarding.parse(undefined).params;

type DeviceOnboardingParams = Partial<{
  offerLedgerSync: boolean;
  connectSeededDevice: boolean;
  connectUnseededDevice: boolean;
}>;

function toMachineInputs(params: DeviceOnboardingParams | undefined): MachineInputs {
  return {
    offerSync: params?.offerLedgerSync ?? false,
    connectSeededDevice: params?.connectSeededDevice ?? false,
    connectUnseededDevice: params?.connectUnseededDevice ?? false,
  };
}

export function useDeviceOnboardingQaViewModel(): DeviceOnboardingQaViewModel {
  const navigate = useNavigate();
  const isReadOnly = useSelector(state => !hasOnboardedDeviceSelector(state));
  const isMockServerEnabled = isMockServerTransportEnabled();
  const feature = useFeature("deviceOnboarding");

  // The flag `enabled` is ignored: this screen starts the funnel whatever its value.
  const [machineInputs, setMachineInputs] = useState<MachineInputs>(() =>
    toMachineInputs({ ...defaultDeviceOnboardingParams, ...feature?.params }),
  );
  const [applyExits, setApplyExits] = useState(false);
  const [exit, setExit] = useState<QaExit | null>(null);
  const [funnel, setFunnel] = useState<QaFunnel | null>(null);
  const startRequestedRef = useRef(false);

  const dmk = useMemo(() => getDeviceManagementKit(), []);
  const connector = useMemo(
    () => createDeviceOnboardingConnector({ isMockServerEnabled }),
    [isMockServerEnabled],
  );

  const leaveOnboarding = useCallback<DeviceOnboardingLeave>((reason, context) => {
    setExit({ reason, deviceModelId: context.deviceModelId, sessionId: context.sessionId });
    setFunnel(null);
  }, []);

  const run = useDeviceOnboardingRun({
    dmk,
    connector,
    createPorts: createDeviceOnboardingPorts,
    leaveOnboarding,
    flags: machineInputs,
  });

  const { connect, reset, status, actorRef, send } = run;

  useEffect(() => {
    if (!startRequestedRef.current || status !== "idle") return;
    startRequestedRef.current = false;
    connect();
  }, [connect, status]);

  const onToggleMachineInput = useCallback((key: MachineInputKey, value: boolean) => {
    setMachineInputs(current => ({ ...current, [key]: value }));
  }, []);

  const onToggleApplyExits = useCallback((value: boolean) => {
    setApplyExits(value);
  }, []);

  const onStart = useCallback(() => {
    setExit(null);
    setFunnel({ wasReadOnlyAtEntry: isReadOnly });
    if (status === "idle") {
      connect();
      return;
    }
    if (status === "exited") reset();
    startRequestedRef.current = true;
  }, [connect, isReadOnly, reset, status]);

  const onCloseFunnel = useCallback(() => {
    if (actorRef.current) {
      send({ type: "QUIT" });
      return;
    }
    reset();
    setFunnel(null);
  }, [actorRef, reset, send]);

  const onBack = useCallback(() => {
    navigate("/settings/developer");
  }, [navigate]);

  return {
    machineInputs,
    applyExits,
    exit,
    funnel,
    runStatus: status,
    onToggleMachineInput,
    onToggleApplyExits,
    onStart,
    onCloseFunnel,
    onBack,
  };
}
