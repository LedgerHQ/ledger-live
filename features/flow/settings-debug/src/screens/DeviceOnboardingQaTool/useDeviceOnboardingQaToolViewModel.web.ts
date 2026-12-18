import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  isExitDeferredToHost,
  useDeviceOnboardingRun,
  type DeviceOnboardingLeave,
  type MachineInputKey,
  type MachineInputs,
  type OnboardingDevice,
} from "@features/platform-device-onboarding";
import { useDeviceOnboardingQaToolLabels } from "../../copy/useDeviceOnboardingQaToolLabels";
import type {
  DeviceOnboardingQaFunnelProps,
  DeviceOnboardingQaToolProps,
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
    useExitHandler,
  } = port;
  const labels = useDeviceOnboardingQaToolLabels();
  const [machineInputs, setMachineInputs] = useState<MachineInputs>(initialMachineInputs);
  const [applyExits, setApplyExits] = useState(false);
  const [exit, setExit] = useState<QaExit | null>(null);
  const [isFunnelOpen, setIsFunnelOpen] = useState(false);
  // Kept after the funnel closes: the exit handler still reads it when the completion lands.
  const [wasReadOnlyAtEntry, setWasReadOnlyAtEntry] = useState(false);
  const [runDevice, setRunDevice] = useState<TDevice | null>(null);
  const startRequestedRef = useRef(false);

  const reportExit = useCallback<DeviceOnboardingLeave>((reason, context) => {
    setExit({ reason, deviceModelId: context.deviceModelId, sessionId: context.sessionId });
    if (!isExitDeferredToHost(reason, context, { defersSyncOffer: true })) {
      setIsFunnelOpen(false);
    }
  }, []);

  const leaveOnboarding = useExitHandler({
    applyExits,
    wasReadOnlyAtEntry,
    runDevice,
    onExit: reportExit,
  });

  const run = useDeviceOnboardingRun({
    dmk,
    connector,
    createPorts,
    releaseRejectedConnection,
    leaveOnboarding,
    flags: machineInputs,
    defersSyncOffer: true,
  });
  const host = useRunHost(run, connector);
  const closeFirmwareHandover =
    typeof host === "object" &&
    host !== null &&
    "closeFirmwareHandover" in host &&
    typeof host.closeFirmwareHandover === "function"
      ? (host.closeFirmwareHandover as () => void)
      : undefined;
  const {
    connect,
    reset,
    abortFirmwareReconnect,
    status,
    error,
    actorRef,
    send,
    sendableEvents,
    state,
    context,
    snapshot,
    device,
    liveDevice,
  } = run;

  const canContinue = sendableEvents.some(sendable => sendable.event.type === "CONTINUE");

  // The exit handler is built before the run exists, so it reads the device from the state.
  useEffect(() => {
    setRunDevice(liveDevice);
  }, [liveDevice]);

  useEffect(() => {
    if (!startRequestedRef.current || status !== "idle") return;
    startRequestedRef.current = false;
    connect();
  }, [connect, status]);

  const onStart = useCallback(() => {
    setExit(null);
    setWasReadOnlyAtEntry(isReadOnly);
    setIsFunnelOpen(true);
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
    if (state === "awaitingSessionAfterFirmwareUpdate") {
      abortFirmwareReconnect();
      setIsFunnelOpen(false);
      return;
    }
    if (actorRef.current) {
      send({ type: "QUIT" });
      return;
    }
    reset();
    setIsFunnelOpen(false);
  }, [abortFirmwareReconnect, actorRef, reset, send, state]);

  const onDismissFunnel = useCallback(() => {
    reset();
    setIsFunnelOpen(false);
  }, [reset]);

  const funnel = useMemo<DeviceOnboardingQaFunnelProps | null>(
    () =>
      isFunnelOpen
        ? {
            wasReadOnlyAtEntry,
            applyExits,
            status,
            error,
            canContinue,
            run: {
              state,
              context,
              snapshot,
              device,
              liveDevice,
              status,
              error,
              actorRef,
              send,
              connect,
              abortFirmwareReconnect,
            },
            onContinue,
            onRetry,
            onClose: onCloseFunnel,
            closeFirmwareHandover,
            onDismissFunnel,
          }
        : null,
    [
      isFunnelOpen,
      wasReadOnlyAtEntry,
      applyExits,
      status,
      error,
      canContinue,
      state,
      context,
      snapshot,
      device,
      liveDevice,
      actorRef,
      send,
      connect,
      abortFirmwareReconnect,
      onContinue,
      onRetry,
      onCloseFunnel,
      closeFirmwareHandover,
      onDismissFunnel,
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
