import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import manager from "@ledgerhq/live-common/manager/index";
import type { AppRequest } from "@ledgerhq/live-common/hw/actions/app";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { InstalledItem } from "@ledgerhq/live-common/apps/types";
import type { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import { setDrawer } from "~/renderer/drawers/Provider";
import useConnectAppAction, { useConnectManagerAction } from "~/renderer/hooks/useConnectAppAction";
import UpdateFirmwareModal from "~/renderer/modals/UpdateFirmwareModal";
import { initialStepId } from "~/renderer/screens/manager/FirmwareUpdate";
import { toAppRestoreItems, type AppRestoreItem } from "../utils/toAppRestoreItems";

export type FirmwareUpdateRequest = Readonly<{
  deviceInfo: DeviceInfo;
  firmwareUpdateContext: FirmwareUpdateContext;
}>;

export type FirmwareUpdateReturn = Readonly<{ updated: boolean }>;

export type FirmwareUpdatePhase = "idle" | "listing" | "updating" | "restoring";

export type FirmwareUpdateWithAppsRestore = Readonly<{
  phase: FirmwareUpdatePhase;
  isAllowManagerOpen: boolean;
  isLocked: boolean;
  retry: () => void;
  apps: readonly AppRestoreItem[];
  listingError: Error | null;
  openFirmwareUpdate: (
    update: FirmwareUpdateRequest,
    onReturn: (result: FirmwareUpdateReturn) => void,
  ) => void;
}>;

type OnReturn = (result: FirmwareUpdateReturn) => void;

type Session =
  | { phase: "listing"; update: FirmwareUpdateRequest; onReturn: OnReturn }
  | { phase: "updating"; onReturn: OnReturn }
  | {
      phase: "restoring";
      onReturn: OnReturn;
      apps: readonly string[];
      pending: readonly string[];
      failed: readonly string[];
    };

const noApps: readonly string[] = [];
const noRestoreApps: readonly AppRestoreItem[] = [];
const idleListRequest = { cancelExecution: true };
const listRequest = {};
const userRefusedAllowManager = "UserRefusedAllowManager";
const drawerOptions = {
  preventBackdropClick: true,
  forceDisableFocusTrap: true,
  withPaddingTop: false,
  onRequestClose: undefined,
};

function canListInstalledApps({ onboarded, isRecoveryMode }: DeviceInfo): boolean {
  return Boolean(onboarded || isRecoveryMode);
}

export function useFirmwareUpdateWithAppsRestore({
  device,
}: Readonly<{ device: Device | null }>): FirmwareUpdateWithAppsRestore {
  const [session, setSession] = useState<Session | null>(null);
  const [listingError, setListingError] = useState<Error | null>(null);
  const deviceRef = useRef(device);
  const completedRef = useRef(false);
  const ownsDrawerRef = useRef(false);
  const handledProblemRef = useRef<unknown>(null);
  const lastAppOpRef = useRef<string | null>(null);

  useEffect(() => {
    deviceRef.current = device;
  }, [device]);

  const finish = useCallback((onReturn: OnReturn, updated: boolean) => {
    setSession(null);
    onReturn({ updated });
  }, []);

  const openUpdateModal = useCallback(
    (
      update: FirmwareUpdateRequest,
      onReturn: OnReturn,
      installed: readonly InstalledItem[],
    ): boolean => {
      const target = deviceRef.current;
      if (!target) return false;

      const appNames = installed.map(({ name }) => name);
      const withAppsToReinstall =
        appNames.length > 0 &&
        manager.firmwareUpdateWillUninstallApps(update.deviceInfo, target.modelId);
      let closed = false;
      completedRef.current = false;

      const closeUpdateModal = () => {
        if (closed) return;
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
            completedRef.current = completed;
          },
        },
        drawerOptions,
      );
      setSession({ phase: "updating", onReturn });
      return true;
    },
    [finish],
  );

  const openFirmwareUpdate = useCallback<FirmwareUpdateWithAppsRestore["openFirmwareUpdate"]>(
    (update, onReturn) => {
      if (!deviceRef.current) return;
      setListingError(null);
      if (!canListInstalledApps(update.deviceInfo)) {
        openUpdateModal(update, onReturn, []);
        return;
      }
      setSession({ phase: "listing", update, onReturn });
    },
    [openUpdateModal],
  );

  const managerAction = useConnectManagerAction();
  const isListing = session?.phase === "listing";
  const listState = managerAction.useHook(device, isListing ? listRequest : idleListRequest);
  const listedInstalled = listState.result?.installed;
  const listError = listState.error;

  useEffect(() => {
    if (session?.phase !== "listing") return;
    if (listedInstalled) {
      openUpdateModal(session.update, session.onReturn, listedInstalled);
      return;
    }
    if (listError) {
      setListingError(listError);
      openUpdateModal(session.update, session.onReturn, []);
    }
  }, [listError, listedInstalled, openUpdateModal, session]);

  const connectAppAction = useConnectAppAction();
  const restoring = session?.phase === "restoring" ? session : null;
  const pending = restoring?.pending ?? noApps;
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
  } = restoreState;

  useEffect(() => {
    if (currentAppOp) lastAppOpRef.current = currentAppOp.name;
  }, [currentAppOp]);

  useEffect(() => {
    if (!restoring) {
      handledProblemRef.current = null;
      lastAppOpRef.current = null;
      return;
    }
    if (opened) {
      finish(restoring.onReturn, true);
      return;
    }
    // The action stops on either an error or a missing app, and neither reaches `opened`.
    // Both objects are new on every event, so comparing them by reference handles each once.
    const problem: unknown = restoreError ?? requiresAppInstallation;
    if (!problem || handledProblemRef.current === problem) return;
    handledProblemRef.current = problem;

    if (restoreError?.name === userRefusedAllowManager) {
      finish(restoring.onReturn, true);
      return;
    }
    // An error clears `currentAppOp` in the action state, so keep the last app seen installing.
    const failedApp =
      [requiresAppInstallation?.appName, currentAppOp?.name, lastAppOpRef.current].find(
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
  }, [currentAppOp, finish, opened, requiresAppInstallation, restoreError, restoring]);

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
      restoring
        ? toAppRestoreItems(restoring.apps, restoring.failed, {
            opened,
            listedApps,
            currentAppOp,
            skippedAppOps,
            installQueue,
          })
        : noRestoreApps,
    [currentAppOp, installQueue, listedApps, opened, restoring, skippedAppOps],
  );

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
  // `retry` restarts the action that is running.
  const isLocked = restoring ? isRestoreLocked : isListing && listState.isLocked;
  const listRetry = listState.onRetry;
  const retry = useCallback(() => {
    if (restoring) retryRestore();
    else if (isListing) listRetry();
  }, [isListing, listRetry, restoring, retryRestore]);

  return {
    phase: session?.phase ?? "idle",
    isAllowManagerOpen,
    isLocked,
    retry,
    apps,
    listingError,
    openFirmwareUpdate,
  };
}
