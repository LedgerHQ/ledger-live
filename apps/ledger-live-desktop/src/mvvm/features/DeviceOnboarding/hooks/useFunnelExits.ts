import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { UNSAFE_NavigationContext, useNavigate } from "react-router";
import { isSyncOnboardingSupported } from "@ledgerhq/live-common/device/use-cases/isSyncOnboardingSupported";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { exitOutcome } from "@features/flow-device-onboarding/web";
import { useFeature } from "@features/platform-feature-flags";
import type {
  DeviceOnboardingContext,
  DeviceOnboardingExitReason,
} from "@features/platform-device-onboarding";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useRedirectToPostOnboardingCallback } from "~/renderer/hooks/useAutoRedirectToPostOnboarding";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import { lastSeenDeviceSelector } from "~/renderer/reducers/settings";
import { completeSeededOnboarding } from "../utils/completeSeededOnboarding";
import { hasPreviousScreen } from "../utils/hasPreviousScreen";
import { FIRMWARE_RECOVERY_UPDATE_ROUTE, NANO_ONBOARDING_ROUTE } from "../utils/routes";

export type FunnelExit = {
  reason: DeviceOnboardingExitReason;
  context: DeviceOnboardingContext;
};

type UseFunnelExitsInput = {
  /** The Ledger of the run. Without it, the last discovered or seen device stands in. */
  runDevice?: Device | null;
  wasReadOnlyAtEntry: boolean;
  /** Off: an exit is only reported through `onExit`; nothing is saved and nothing navigates. */
  applyExits: boolean;
  onExit?: (exit: FunnelExit) => void;
  onOfferLedgerSync: () => void;
  /** The location state of the entry, kept on the legacy onboarding (e.g. `fromQuickAction`). */
  entryState?: unknown;
};

function legacyOnboardingRoute(device: Device | null): string {
  return device && isSyncOnboardingSupported(device.modelId)
    ? `/onboarding/sync/${device.modelId}`
    : NANO_ONBOARDING_ROUTE;
}

export function useFunnelExits({
  runDevice,
  wasReadOnlyAtEntry,
  applyExits,
  onExit,
  onOfferLedgerSync,
  entryState,
}: UseFunnelExitsInput) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const currentDevice = useSelector(getCurrentDevice);
  const lastSeenDevice = useSelector(lastSeenDeviceSelector);
  const redirectToPostOnboarding = useRedirectToPostOnboardingCallback();
  const isOsUpdatesEnabled = useFeature("ldmkOsUpdates")?.enabled ?? false;
  const hasCompletedRef = useRef(false);
  const hasLandedRef = useRef(false);
  const [hasCompleted, setHasCompleted] = useState(false);

  const lastSeenModelId = lastSeenDevice?.modelId;
  const device: Device | null = useMemo(
    () =>
      runDevice ??
      currentDevice ??
      (lastSeenModelId ? { deviceId: "", modelId: lastSeenModelId, wired: false } : null),
    [runDevice, currentDevice, lastSeenModelId],
  );

  // The landing waits for a render: the redirect reads the settings the completion just saved.
  useEffect(() => {
    if (!hasCompleted || hasLandedRef.current) return;
    hasLandedRef.current = true;
    if (wasReadOnlyAtEntry && redirectToPostOnboarding()) return;
    navigate("/");
  }, [hasCompleted, navigate, redirectToPostOnboarding, wasReadOnlyAtEntry]);

  const complete = useCallback(() => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    completeSeededOnboarding({ dispatch, device, wasReadOnlyAtEntry });
    setHasCompleted(true);
  }, [device, dispatch, wasReadOnlyAtEntry]);

  const goBack = useCallback(() => {
    if (hasPreviousScreen(navigator)) navigate(-1);
    else navigate("/");
  }, [navigator, navigate]);

  return useCallback(
    (reason: DeviceOnboardingExitReason, context: DeviceOnboardingContext) => {
      onExit?.({ reason, context });
      if (!applyExits) return;
      if (context.onboardedOnEntry === false) {
        if (reason === "completed") return;
        if (reason === "userQuit") {
          navigate("/");
          return;
        }
      }
      const outcome = exitOutcome(reason, context);
      switch (reason) {
        case "completed":
          complete();
          return;
        case "offerLedgerSync":
          onOfferLedgerSync();
          return;
        case "resumeFirmwareUpdate": {
          const osUpdateRecoversDevice =
            isOsUpdatesEnabled && device !== null && isSyncOnboardingSupported(device.modelId);
          navigate(
            osUpdateRecoversDevice ? legacyOnboardingRoute(device) : FIRMWARE_RECOVERY_UPDATE_ROUTE,
          );
          return;
        }
        case "legacyFallback":
          if (outcome === "done") complete();
          else if (outcome === "aborted") goBack();
          else navigate(legacyOnboardingRoute(device), { state: entryState });
          return;
        case "userQuit":
          if (outcome === "done") complete();
          else goBack();
          return;
      }
    },
    [
      applyExits,
      complete,
      device,
      entryState,
      goBack,
      isOsUpdatesEnabled,
      navigate,
      onExit,
      onOfferLedgerSync,
    ],
  );
}
