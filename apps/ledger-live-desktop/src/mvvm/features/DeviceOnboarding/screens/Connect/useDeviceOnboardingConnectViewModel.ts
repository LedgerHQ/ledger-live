import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { UNSAFE_NavigationContext, useNavigate } from "react-router";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { getDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import type { DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { useFeature } from "@features/platform-feature-flags";
import { useDeviceOnboardingRun } from "@features/platform-device-onboarding";
import { useSelector } from "LLD/hooks/redux";
import { useDeviceOnboardingRunHost } from "LLD/hooks/useDeviceOnboardingRunHost";
import { isMockServerTransportEnabled } from "~/renderer/mockServerTransport";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";
import { useFunnelExits } from "../../hooks/useFunnelExits";
import { useOpensDeviceOnboarding } from "../../hooks/useOpensDeviceOnboarding";
import { createDeviceOnboardingConnector } from "../../utils/deviceConnector";
import { hasPreviousScreen } from "../../utils/hasPreviousScreen";
import { toMachineInputs } from "../../utils/machineInputs";
import { createDeviceOnboardingPorts } from "../../utils/ports";
import { NANO_ONBOARDING_ROUTE } from "../../utils/routes";

// The Ledger Sync step is not built on Desktop yet: the run never offers it.
const noLedgerSyncOffer = () => undefined;

export type DeviceOnboardingConnectViewModel = Readonly<{
  isEnabled: boolean;
  /** Changes when the connect screen must start again from the discovery. */
  connectAttempt: number;
  funnel: DeviceOnboardingQaFunnelProps | null;
  onConnected: (result: DeviceConnectionResult) => void;
  onDeviceNotFound: () => void;
  onLeave: () => void;
}>;

export function useDeviceOnboardingConnectViewModel(): DeviceOnboardingConnectViewModel {
  const navigate = useNavigate();
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const isEnabled = useOpensDeviceOnboarding();
  const feature = useFeature("deviceOnboarding");
  const hasOnboardedDevice = useSelector(hasOnboardedDeviceSelector);
  const [wasReadOnlyAtEntry] = useState(!hasOnboardedDevice);
  const [isConnected, setIsConnected] = useState(false);
  const [connectAttempt, setConnectAttempt] = useState(0);
  const [runDevice, setRunDevice] = useState<Device | null>(null);

  const dmk = useMemo(() => getDeviceManagementKit(), []);
  const isMockServerEnabled = isMockServerTransportEnabled();
  const connector = useMemo(
    () => createDeviceOnboardingConnector({ isMockServerEnabled }),
    [isMockServerEnabled],
  );
  const flags = useMemo(
    () => ({ ...toMachineInputs(feature?.params), offerSync: false }),
    [feature?.params],
  );

  const leaveOnboarding = useFunnelExits({
    runDevice,
    wasReadOnlyAtEntry,
    applyExits: true,
    onOfferLedgerSync: noLedgerSyncOffer,
  });

  const run = useDeviceOnboardingRun({
    dmk,
    connector,
    createPorts: createDeviceOnboardingPorts,
    leaveOnboarding,
    flags,
  });
  useDeviceOnboardingRunHost(run);
  const {
    adopt,
    reset,
    abortFirmwareReconnect,
    actorRef,
    send,
    sendableEvents,
    state,
    context,
    snapshot,
    liveDevice,
    status,
    error,
    connect,
  } = run;

  // The exit handler is built before the run exists, so it reads the device from the state.
  useEffect(() => {
    setRunDevice(liveDevice);
  }, [liveDevice]);

  const onLeave = useCallback(() => {
    if (hasPreviousScreen(navigator)) navigate(-1);
    else navigate("/onboarding/welcome");
  }, [navigate, navigator]);

  const onConnected = useCallback(
    (result: DeviceConnectionResult) => {
      setIsConnected(true);
      adopt(connector.adopt(result));
    },
    [adopt, connector],
  );

  const onDeviceNotFound = useCallback(() => {
    navigate(NANO_ONBOARDING_ROUTE, { state: { missingDevice: true } });
  }, [navigate]);

  const onContinue = useCallback(() => send({ type: "CONTINUE" }), [send]);

  // The session is gone: the user connects the device again from the discovery.
  const onRetry = useCallback(() => {
    reset();
    setIsConnected(false);
    setConnectAttempt(attempt => attempt + 1);
  }, [reset]);

  const onCloseFunnel = useCallback(() => {
    if (state === "awaitingSessionAfterFirmwareUpdate") {
      abortFirmwareReconnect();
      onLeave();
      return;
    }
    // The machine exits as `userQuit`: the exit handler leaves the onboarding.
    if (actorRef.current) {
      send({ type: "QUIT" });
      return;
    }
    reset();
    onLeave();
  }, [abortFirmwareReconnect, actorRef, onLeave, reset, send, state]);

  const canContinue = sendableEvents.some(sendable => sendable.event.type === "CONTINUE");

  const funnel = useMemo<DeviceOnboardingQaFunnelProps | null>(
    () =>
      isConnected
        ? {
            wasReadOnlyAtEntry,
            applyExits: true,
            status,
            error,
            canContinue,
            run: { state, context, snapshot, liveDevice, status, error, send, connect },
            onContinue,
            onRetry,
            onClose: onCloseFunnel,
          }
        : null,
    [
      isConnected,
      wasReadOnlyAtEntry,
      status,
      error,
      canContinue,
      state,
      context,
      snapshot,
      liveDevice,
      send,
      connect,
      onContinue,
      onRetry,
      onCloseFunnel,
    ],
  );

  return { isEnabled, connectAttempt, funnel, onConnected, onDeviceNotFound, onLeave };
}
