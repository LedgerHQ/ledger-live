import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import manager from "@ledgerhq/live-common/manager/index";
import type { AppRequest } from "@ledgerhq/live-common/hw/actions/app";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { InstalledItem } from "@ledgerhq/live-common/apps/types";
import type { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import {
  toAppRestoreItems,
  toAppRestoreProgress,
  useReconnectWhileDeviceOff,
  type AppRestoreItem,
} from "@features/flow-device-onboarding";
import { setDrawer } from "~/renderer/drawers/Provider";
import useConnectAppAction, { useConnectManagerAction } from "~/renderer/hooks/useConnectAppAction";
import { useKeepScreenAwake } from "~/renderer/hooks/useKeepScreenAwake";
import UpdateFirmwareModal from "~/renderer/modals/UpdateFirmwareModal";
import { initialStepId } from "~/renderer/screens/manager/FirmwareUpdate";
import { toSkippedAppReason } from "../utils/toSkippedAppReason";

export type FirmwareUpdateRequest = Readonly<{
  deviceInfo: DeviceInfo;
  firmwareUpdateContext: FirmwareUpdateContext;
}>;

export type FirmwareUpdateReturn = Readonly<{ updated: boolean }>;

export type FirmwareUpdatePhase = "idle" | "listing" | "updating" | "restoring" | "reconnecting";

export type FirmwareUpdateWithAppsRestore = Readonly<{
  phase: FirmwareUpdatePhase;
  isAllowManagerOpen: boolean;
  isLocked: boolean;
  retry: () => void;
  cancel: () => void;
  apps: readonly AppRestoreItem[];
  listingError: Error | null;
  restoreError: Error | null;
  openFirmwareUpdate: (
    update: FirmwareUpdateRequest,
    onReturn: (result: FirmwareUpdateReturn) => void,
  ) => void;
  /** Drops the session without a result, for when the host leaves the update flow. */
  reset: () => void;
}>;

type OnReturn = (result: FirmwareUpdateReturn) => void;

// The manager action keeps its last result and error when it is not running. A listing only
// accepts a result or an error that appears after it starts.
type ListSnapshot = Readonly<{ result: unknown; error: unknown }>;

type RestoreSession = Readonly<{
  onReturn: OnReturn;
  apps: readonly string[];
  pending: readonly string[];
  failed: readonly string[];
  expectedDevice: Device;
}>;

type Session =
  | {
      phase: "listing";
      update: FirmwareUpdateRequest;
      onReturn: OnReturn;
      stale: ListSnapshot;
    }
  | { phase: "updating"; onReturn: OnReturn }
  | ({ phase: "restoring" } & RestoreSession)
  | ({ phase: "reconnecting"; droppedDevice: Device | null } & RestoreSession);

const noApps: readonly string[] = [];
const noRestoreApps: readonly AppRestoreItem[] = [];
const idleListRequest = { cancelExecution: true };
const listRequest = {};
const userRefusedAllowManager = "UserRefusedAllowManager";
const disconnectedWhileSendingTag = "DeviceDisconnectedWhileSendingError";
const reconnectFailedMessage = "The device did not reconnect in time";
const drawerOptions = {
  preventBackdropClick: true,
  forceDisableFocusTrap: true,
  withPaddingTop: false,
  onRequestClose: undefined,
};

// In OSU or bootloader mode the manager only emits the mode, with no list and no error, so
// listing would wait forever.
function canListInstalledApps({
  onboarded,
  isRecoveryMode,
  isOSU,
  isBootloader,
}: DeviceInfo): boolean {
  if (isOSU || isBootloader) return false;
  return Boolean(onboarded || isRecoveryMode);
}

function isDisconnectedWhileSending(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { _tag, originalError } = error as { _tag?: unknown; originalError?: unknown };
  return _tag === disconnectedWhileSendingTag || isDisconnectedWhileSending(originalError);
}

export function useFirmwareUpdateWithAppsRestore({
  device,
  connect,
}: Readonly<{
  device: Device | null;
  connect: (expectedDevice: Device) => void;
}>): FirmwareUpdateWithAppsRestore {
  const [sessionState, setSessionState] = useState<Session | null>(null);
  const session = sessionState;
  const sessionRef = useRef<Session | null>(null);
  const setSession = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSessionState(next);
  }, []);
  useKeepScreenAwake(session !== null);
  const [listingErrorState, setListingErrorState] = useState<Error | null>(null);
  const listingError = listingErrorState;
  const listingErrorRef = useRef<Error | null>(null);
  const setListingError = useCallback((next: Error | null) => {
    listingErrorRef.current = next;
    setListingErrorState(next);
  }, []);
  const deviceRef = useRef(device);
  const completedRef = useRef(false);
  const ownsDrawerRef = useRef(false);
  const handledProblemRef = useRef<unknown>(null);
  const lastAppOpRef = useRef<string | null>(null);
  const hasRestoredRef = useRef(false);
  const listSnapshotRef = useRef<ListSnapshot>({ result: null, error: null });
  // Bumped by `reset`: the drawer callbacks of a dropped session then do nothing.
  const generationRef = useRef(0);

  useEffect(() => {
    deviceRef.current = device;
  }, [device]);

  const finish = useCallback(
    (onReturn: OnReturn, updated: boolean) => {
      setSession(null);
      onReturn({ updated });
    },
    [setSession],
  );

  useEffect(() => {
    if (session?.phase === "listing" && device === null) finish(session.onReturn, false);
  }, [device, finish, session]);

  const openUpdateModal = useCallback(
    (
      update: FirmwareUpdateRequest,
      onReturn: OnReturn,
      installed: readonly InstalledItem[],
    ): boolean => {
      const target = deviceRef.current;
      if (!target) {
        finish(onReturn, false);
        return false;
      }

      const appNames = installed.map(({ name }) => name);
      const withAppsToReinstall =
        appNames.length > 0 &&
        manager.firmwareUpdateWillUninstallApps(update.deviceInfo, target.modelId);
      let closed = false;
      const generation = generationRef.current;
      completedRef.current = false;

      const closeUpdateModal = () => {
        if (closed || generation !== generationRef.current) return;
        closed = true;
        ownsDrawerRef.current = false;
        setDrawer();
        if (completedRef.current && withAppsToReinstall) {
          setSession({
            phase: "restoring",
            onReturn,
            apps: appNames,
            pending: appNames,
            failed: noApps,
            expectedDevice: deviceRef.current ?? target,
          });
          return;
        }
        finish(onReturn, completedRef.current);
      };

      ownsDrawerRef.current = true;
      setDrawer(
        UpdateFirmwareModal,
        {
          withAppsToReinstall,
          withResetStep: manager.firmwareUpdateNeedsLegacyBlueResetInstructions(
            update.deviceInfo,
            target.modelId,
          ),
          onDrawerClose: closeUpdateModal,
          onRequestClose: closeUpdateModal,
          firmware: update.firmwareUpdateContext,
          stepId: initialStepId({ deviceInfo: update.deviceInfo, device: target }),
          deviceModelId: target.modelId,
          deviceInfo: update.deviceInfo,
          device: target,
          installed,
          setFirmwareUpdateCompleted: (completed: boolean) => {
            // A dropped drawer may still report: that must not mark the update that replaced it.
            if (generation !== generationRef.current) return;
            completedRef.current = completed;
          },
        },
        drawerOptions,
      );
      setSession({ phase: "updating", onReturn });
      return true;
    },
    [finish, setSession],
  );

  const openFirmwareUpdate = useCallback<FirmwareUpdateWithAppsRestore["openFirmwareUpdate"]>(
    (update, onReturn) => {
      if (!deviceRef.current) {
        onReturn({ updated: false });
        return;
      }
      setListingError(null);
      if (!canListInstalledApps(update.deviceInfo)) {
        openUpdateModal(update, onReturn, []);
        return;
      }
      setSession({
        phase: "listing",
        update,
        onReturn,
        stale: listSnapshotRef.current,
      });
    },
    [openUpdateModal, setListingError, setSession],
  );

  const managerAction = useConnectManagerAction();
  const isListing = session?.phase === "listing";
  const listState = managerAction.useHook(device, isListing ? listRequest : idleListRequest);
  const listedInstalled = listState.result?.installed;
  const listError = listState.error;

  useEffect(() => {
    listSnapshotRef.current = { result: listState.result, error: listState.error };
  });

  useEffect(() => {
    if (session?.phase !== "listing" || deviceRef.current === null) return;
    const isNewResult = listState.result !== session.stale.result;
    const isNewError = listState.error !== session.stale.error;
    if (isNewResult && listedInstalled) {
      openUpdateModal(session.update, session.onReturn, listedInstalled);
      return;
    }
    if (isNewError && listError) {
      setListingError(listError);
    }
  }, [
    listError,
    listedInstalled,
    listState.error,
    listState.result,
    openUpdateModal,
    session,
    setListingError,
  ]);

  const connectAppAction = useConnectAppAction();
  const restoreSession =
    session?.phase === "restoring" || session?.phase === "reconnecting" ? session : null;
  const restoring = session?.phase === "restoring" ? session : null;
  const reconnecting = session?.phase === "reconnecting" ? session : null;
  // Not from `restoring`: its request would change while the device is away and restart the action.
  const pending = restoreSession?.pending ?? noApps;
  const restoreRequest = useMemo<AppRequest>(
    () => ({
      appName: "BOLOS",
      dependencies: pending.map(appName => ({ appName })),
      withInlineInstallProgress: true,
      allowPartialDependencies: true,
    }),
    [pending],
  );
  const restoreState = connectAppAction.useHook(restoring ? device : null, restoreRequest);
  const {
    opened,
    error: restoreError,
    currentAppOp,
    requiresAppInstallation,
    isLocked: isRestoreLocked,
    onRetry: retryRestore,
    device: restoredDevice,
  } = restoreState;
  // A `disconnected` event clears the action's device without an error. Only a device the action
  // has already seen counts, since it also starts without one until its first `deviceChange`.
  const restoreDeviceSeenRef = useRef(false);

  useEffect(() => {
    if (!restoring) {
      restoreDeviceSeenRef.current = false;
      return;
    }
    if (restoredDevice) restoreDeviceSeenRef.current = true;
  }, [restoredDevice, restoring]);

  const { timedOut: reconnectTimedOut, retry: reconnectRetry } = useReconnectWhileDeviceOff({
    deviceOff: reconnecting !== null,
    expectedDevice: restoreSession?.expectedDevice ?? null,
    connect,
  });
  const reconnectError = useMemo(
    () => (reconnectTimedOut ? new Error(reconnectFailedMessage) : null),
    [reconnectTimedOut],
  );

  useEffect(() => {
    if (currentAppOp) lastAppOpRef.current = currentAppOp.name;
  }, [currentAppOp]);

  useEffect(() => {
    if (!restoring) {
      handledProblemRef.current = null;
      lastAppOpRef.current = null;
      if (hasRestoredRef.current) {
        hasRestoredRef.current = false;
        retryRestore();
      }
      return;
    }
    hasRestoredRef.current = true;
    if (opened) {
      finish(restoring.onReturn, true);
      return;
    }
    if (restoreError?.name === userRefusedAllowManager) {
      finish(restoring.onReturn, true);
      return;
    }
    const droppedInAction = restoreDeviceSeenRef.current && restoredDevice === null;
    const deviceLost =
      device === null || droppedInAction || isDisconnectedWhileSending(restoreError);
    if (deviceLost) {
      setSession({ ...restoring, phase: "reconnecting", droppedDevice: device });
      return;
    }
    const errorStopsRestore = restoreError != null;
    if (errorStopsRestore || !requiresAppInstallation) return;
    // Both objects are new on every event, so comparing them by reference handles each once.
    if (handledProblemRef.current === requiresAppInstallation) return;
    handledProblemRef.current = requiresAppInstallation;

    // A missing app clears `currentAppOp` in the action state, so use the last app seen
    // installing. `requiresAppInstallation.appName` is the first app of the whole plan, not the one
    // that failed, so it is not used to identify the failed app.
    const failedApp =
      [currentAppOp?.name, lastAppOpRef.current].find(
        name => name != null && restoring.pending.includes(name),
      ) ?? restoring.pending[0];
    lastAppOpRef.current = null;
    const stillPending = restoring.pending.filter(name => name !== failedApp);
    if (stillPending.length === 0) {
      finish(restoring.onReturn, true);
      return;
    }
    setSession({
      ...restoring,
      pending: stillPending,
      failed: [...restoring.failed, failedApp],
    });
  }, [
    currentAppOp,
    device,
    finish,
    opened,
    requiresAppInstallation,
    restoreError,
    restoredDevice,
    restoring,
    retryRestore,
    setSession,
  ]);

  useEffect(() => {
    if (!reconnecting) return;
    const deviceIsBack = device !== null && device !== reconnecting.droppedDevice;
    if (!deviceIsBack) return;
    setSession({
      phase: "restoring",
      onReturn: reconnecting.onReturn,
      apps: reconnecting.apps,
      pending: reconnecting.pending,
      failed: reconnecting.failed,
      expectedDevice: device,
    });
  }, [device, reconnecting, setSession]);

  useEffect(
    () => () => {
      if (!ownsDrawerRef.current) return;
      ownsDrawerRef.current = false;
      setDrawer();
    },
    [],
  );

  const { listedApps, skippedAppOps, installQueue } = restoreState;
  const apps = useMemo(
    () =>
      restoreSession
        ? toAppRestoreItems(
            restoreSession.apps,
            restoreSession.failed,
            toAppRestoreProgress({
              opened,
              listedApps,
              currentAppOp,
              skippedAppOps: skippedAppOps.map(({ appOp, reason }) => ({
                appOp,
                reason: toSkippedAppReason(reason),
              })),
              installQueue,
            }),
          )
        : noRestoreApps,
    [currentAppOp, installQueue, listedApps, opened, restoreSession, skippedAppOps],
  );

  // `retryRestore` changes identity with the restored device. Reading it from a ref keeps `reset`
  // stable, so effects that depend on `reset` do not tear the active flow down.
  const retryRestoreRef = useRef(retryRestore);
  useEffect(() => {
    retryRestoreRef.current = retryRestore;
  }, [retryRestore]);

  const reset = useCallback(() => {
    if (
      sessionRef.current === null &&
      !ownsDrawerRef.current &&
      !hasRestoredRef.current &&
      listingErrorRef.current === null
    ) {
      return;
    }
    generationRef.current += 1;
    if (ownsDrawerRef.current) {
      ownsDrawerRef.current = false;
      setDrawer();
    }
    completedRef.current = false;
    handledProblemRef.current = null;
    lastAppOpRef.current = null;
    if (hasRestoredRef.current) {
      hasRestoredRef.current = false;
      retryRestoreRef.current();
    }
    setListingError(null);
    setSession(null);
  }, [setListingError, setSession]);

  const isAllowManagerOpen = restoring
    ? restoreState.allowManagerRequested &&
      !restoreState.allowManagerGranted &&
      !restoreState.error &&
      !restoreState.opened
    : isListing &&
      listState.allowManagerRequested &&
      !listState.allowManagerGranted &&
      !listedInstalled;

  // A locked device stops the action without an error, and unlocking does not restart it.
  // `retry` restarts the action that is running, or the wait for the device.
  const isLocked = restoring ? isRestoreLocked : isListing && listState.isLocked;
  const listRetry = listState.onRetry;
  const retry = useCallback(() => {
    if (restoring) {
      // The retry clears the action's device until it connects again: that is not a drop.
      restoreDeviceSeenRef.current = false;
      retryRestore();
    } else if (reconnecting) reconnectRetry();
    else if (isListing) {
      setListingError(null);
      listRetry();
    }
  }, [
    isListing,
    listRetry,
    reconnectRetry,
    reconnecting,
    restoring,
    retryRestore,
    setListingError,
  ]);

  const cancel = useCallback(() => {
    if (session?.phase === "listing") finish(session.onReturn, false);
  }, [finish, session]);

  return {
    phase: session?.phase ?? "idle",
    isAllowManagerOpen,
    isLocked,
    retry,
    cancel,
    apps,
    listingError,
    restoreError: restoring ? (restoreError ?? null) : reconnectError,
    openFirmwareUpdate,
    reset,
  };
}
