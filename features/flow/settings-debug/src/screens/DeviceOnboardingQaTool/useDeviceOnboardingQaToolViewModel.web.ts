import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useDeviceOnboardingRun,
  type DeviceOnboardingLeave,
  type OnboardingDevice,
} from "@features/platform-device-onboarding";
import { useDeviceOnboardingQaToolLabels } from "../../copy/useDeviceOnboardingQaToolLabels";
import type {
  DeviceOnboardingQaFunnelProps,
  DeviceOnboardingQaToolProps,
  MachineInputKey,
  MachineInputs,
  QaExit,
} from "./DeviceOnboardingQaTool.types";
import type { DeviceOnboardingQaToolViewProps } from "./DeviceOnboardingQaToolView.types";

const MACHINE_INPUT_KEYS = [
  "offerSync",
  "connectSeededDevice",
  "connectUnseededDevice",
] as const satisfies readonly MachineInputKey[];

export function useDeviceOnboardingQaToolViewModel<
  TDevice extends OnboardingDevice,
  THostState = void,
>({
  port,
  renderFunnel,
  onOpenPreview,
  onBack,
  testID,
}: DeviceOnboardingQaToolProps<TDevice, THostState>): DeviceOnboardingQaToolViewProps {
  const {
    dmk,
    connector,
    createPorts,
    releaseRejectedConnection,
    initialMachineInputs,
    isReadOnly,
    useRunHost,
  } = port;
  const labels = useDeviceOnboardingQaToolLabels();
  const [machineInputs, setMachineInputs] = useState<MachineInputs>(initialMachineInputs);
  const [applyExits, setApplyExits] = useState(false);
  const [exit, setExit] = useState<QaExit | null>(null);
  const [wasReadOnlyAtEntry, setWasReadOnlyAtEntry] = useState<boolean | null>(null);
  const startRequestedRef = useRef(false);

  const leaveOnboarding = useCallback<DeviceOnboardingLeave>((reason, context) => {
    setExit({ reason, deviceModelId: context.deviceModelId, sessionId: context.sessionId });
    setWasReadOnlyAtEntry(null);
  }, []);

  const run = useDeviceOnboardingRun({
    dmk,
    connector,
    createPorts,
    releaseRejectedConnection,
    leaveOnboarding,
    flags: machineInputs,
  });
  const host = useRunHost(run, connector);
  const { connect, reset, status, error, actorRef, send, sendableEvents } = run;

  const canContinue = sendableEvents.some(sendable => sendable.event.type === "CONTINUE");

  useEffect(() => {
    if (!startRequestedRef.current || status !== "idle") return;
    startRequestedRef.current = false;
    connect();
  }, [connect, status]);

  const onStart = useCallback(() => {
    setExit(null);
    setWasReadOnlyAtEntry(isReadOnly);
    if (status === "idle") {
      connect();
      return;
    }
    // A run left by a previous funnel (exited, or completed unseeded) is reset before connecting.
    reset();
    startRequestedRef.current = true;
  }, [connect, isReadOnly, reset, status]);

  const onContinue = useCallback(() => {
    send({ type: "CONTINUE" });
  }, [send]);

  const onRetry = useCallback(() => {
    connect();
  }, [connect]);

  const onCloseFunnel = useCallback(() => {
    if (actorRef.current) {
      send({ type: "QUIT" });
      return;
    }
    reset();
    setWasReadOnlyAtEntry(null);
  }, [actorRef, reset, send]);

  const funnel = useMemo<DeviceOnboardingQaFunnelProps | null>(
    () =>
      wasReadOnlyAtEntry === null
        ? null
        : {
            wasReadOnlyAtEntry,
            applyExits,
            status,
            error,
            canContinue,
            onContinue,
            onRetry,
            onClose: onCloseFunnel,
          },
    [
      wasReadOnlyAtEntry,
      applyExits,
      status,
      error,
      canContinue,
      onContinue,
      onRetry,
      onCloseFunnel,
    ],
  );

  const machineInputRows = MACHINE_INPUT_KEYS.map(id => ({
    id,
    name: `device-onboarding-qa-${id}`,
    label: labels.machineInput(id),
    selected: machineInputs[id],
    onChange: (selected: boolean) => setMachineInputs(current => ({ ...current, [id]: selected })),
  }));

  return {
    header: onBack ? { title: labels.title, backLabel: labels.back, onBack } : undefined,
    machineInputs: machineInputRows,
    applyExits: {
      name: "device-onboarding-qa-apply-exits",
      label: labels.applyExits.label,
      selected: applyExits,
      onChange: setApplyExits,
      explanation: labels.applyExits.hint,
    },
    connectLabel: labels.connect,
    exit: {
      title: labels.exit.title,
      emptyLabel: labels.exit.none,
      exit,
      reasonLabel: labels.exit.reason,
      modelLabel: labels.exit.model,
      sessionLabel: labels.exit.session,
    },
    funnel,
    renderFunnel: funnelProps => renderFunnel(funnelProps, host),
    ...(onOpenPreview ? { preview: { label: labels.preview, onOpen: onOpenPreview } } : {}),
    onStart,
    testID,
  };
}
