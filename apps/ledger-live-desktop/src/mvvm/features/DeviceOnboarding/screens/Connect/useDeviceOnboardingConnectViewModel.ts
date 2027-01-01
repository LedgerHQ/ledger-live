import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { UNSAFE_NavigationContext, useLocation, useNavigate, type Location } from "react-router";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";
import {
  OnboardingStep,
  useDeviceOnboardingRun,
  type DeviceOnboardingFunnelProps,
} from "@features/platform-device-onboarding";
import { useSelector } from "LLD/hooks/redux";
import {
  useDeviceOnboardingRunHost,
  type DeviceOnboardingRunHost,
} from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunHost";
import { hasOnboardedDeviceSelector } from "~/renderer/reducers/settings";
import { useCloseDeviceOnboarding } from "LLD/features/DeviceOnboarding/hooks/useCloseDeviceOnboarding";
import { useDeviceOnboardingRunSetup } from "LLD/features/DeviceOnboarding/hooks/useDeviceOnboardingRunSetup";
import { useFunnelExits } from "LLD/features/DeviceOnboarding/hooks/useFunnelExits";
import { useOfferSync } from "LLD/features/DeviceOnboarding/hooks/useOfferSync";
import { hasPreviousScreen } from "LLD/features/DeviceOnboarding/utils/hasPreviousScreen";
import { DEVICE_ONBOARDING_SELECT_DEVICE_ROUTE } from "LLD/features/DeviceOnboarding/utils/routes";

/** States where the run has not yet chosen between its own screens and leaving the funnel. */
const UNDECIDED_STATES: ReadonlySet<unknown> = new Set([
  null,
  "readingState",
  "routing",
  "legacyFallback",
]);

const openSessionIds = (dmk: ReturnType<typeof useDeviceOnboardingRunSetup>["dmk"]) =>
  new Set(dmk.listConnectedDevices().map(device => device.sessionId));

export type DeviceOnboardingConnectViewModel = Readonly<{
  connectAttempt: number;
  funnel: DeviceOnboardingFunnelProps | null;
  host: DeviceOnboardingRunHost;
  backLabel: string;
  closeLabel: string;
  onConnected: (result: DeviceConnectionResult) => void;
  onDeviceNotFound: () => void;
  onLeave: () => void;
  onClose: () => void;
}>;

export function useDeviceOnboardingConnectViewModel(): DeviceOnboardingConnectViewModel {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location: Location<{ fromRecover?: boolean; deviceId?: string } | null> = useLocation();
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const hasOnboardedDevice = useSelector(hasOnboardedDeviceSelector);
  const [wasReadOnlyAtEntry] = useState(!hasOnboardedDevice);
  const [isConnected, setIsConnected] = useState(false);
  const [showsFunnel, setShowsFunnel] = useState(false);
  const [connectAttempt, setConnectAttempt] = useState(0);
  const [runDevice, setRunDevice] = useState<Device | null>(null);

  const { dmk, connector, createPorts, releaseRejectedConnection, machineInputs } =
    useDeviceOnboardingRunSetup();
  // Taken once: a session opened by an earlier attempt is still ours after a retry.
  const [sessionsBeforeOnboarding] = useState(() => openSessionIds(dmk));
  // The machine offers Ledger Sync only after a seeded device. The host shows the unseeded offer.
  const offerSync = useOfferSync();
  const flags = useMemo(() => ({ ...machineInputs, offerSync }), [machineInputs, offerSync]);

  const leaveOnboarding = useFunnelExits({
    runDevice,
    wasReadOnlyAtEntry,
    applyExits: true,
    entryState: location.state,
  });

  const run = useDeviceOnboardingRun({
    dmk,
    connector,
    createPorts,
    releaseRejectedConnection,
    leaveOnboarding,
    flags,
    defersSyncOffer: true,
  });
  const host = useDeviceOnboardingRunHost(run, connector);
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
    device,
    liveDevice,
    status,
    error,
    connect,
  } = run;

  // The exit handler is built before the run exists, so it reads the device from the state.
  useEffect(() => {
    setRunDevice(liveDevice);
  }, [liveDevice]);

  // Latched: a later reconnect reads the device again without going back to the connect screen.
  if (isConnected && !showsFunnel && (error || !UNDECIDED_STATES.has(state))) {
    setShowsFunnel(true);
  }

  const onClose = useCloseDeviceOnboarding();

  const onLeave = useCallback(() => {
    if (hasPreviousScreen(navigator)) navigate(-1);
    else onClose();
  }, [navigate, navigator, onClose]);

  const onConnected = useCallback(
    (result: DeviceConnectionResult) => {
      setIsConnected(true);
      adopt(
        connector.adopt(result, {
          isNewSession: !sessionsBeforeOnboarding.has(result.sessionId),
        }),
      );
    },
    [adopt, connector, sessionsBeforeOnboarding],
  );

  const onDeviceNotFound = useCallback(() => {
    navigate(DEVICE_ONBOARDING_SELECT_DEVICE_ROUTE, { replace: true, state: location.state });
  }, [location.state, navigate]);

  const onContinue = useCallback(() => send({ type: "CONTINUE" }), [send]);

  const resumingRecover =
    state === "awaitingStart" &&
    location.state?.fromRecover === true &&
    Boolean(location.state.deviceId) &&
    location.state.deviceId === snapshot?.context.deviceId &&
    snapshot?.context.onboardedOnEntry === false &&
    snapshot.context.lastDeviceState?.currentOnboardingStep === OnboardingStep.RecoverRestore;
  useEffect(() => {
    if (resumingRecover) onContinue();
  }, [onContinue, resumingRecover]);

  const onRetry = useCallback(() => {
    reset();
    setIsConnected(false);
    setShowsFunnel(false);
    setConnectAttempt(attempt => attempt + 1);
  }, [reset]);

  const onCloseFunnel = useCallback(() => {
    if (state === "deviceBusy") {
      onClose();
      return;
    }
    if (state === "awaitingSessionAfterFirmwareUpdate") {
      abortFirmwareReconnect();
      return;
    }
    if (actorRef.current) {
      send({ type: "QUIT" });
      return;
    }
    reset();
    onLeave();
  }, [abortFirmwareReconnect, actorRef, onClose, onLeave, reset, send, state]);

  const canContinue = sendableEvents.some(sendable => sendable.event.type === "CONTINUE");
  const visibleState = resumingRecover ? null : state;

  const funnel = useMemo<DeviceOnboardingFunnelProps | null>(
    () =>
      showsFunnel
        ? {
            wasReadOnlyAtEntry,
            applyExits: true,
            status,
            error,
            canContinue,
            run: {
              state: visibleState,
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
          }
        : null,
    [
      showsFunnel,
      wasReadOnlyAtEntry,
      status,
      error,
      canContinue,
      visibleState,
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
    ],
  );

  return {
    connectAttempt,
    funnel,
    host,
    backLabel: t("common.back"),
    closeLabel: t("common.close"),
    onConnected,
    onDeviceNotFound,
    onLeave,
    onClose,
  };
}
