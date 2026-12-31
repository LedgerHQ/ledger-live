import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flex, Popin } from "@ledgerhq/react-ui";
import manager from "@ledgerhq/live-common/manager/index";
import type { InstalledItem } from "@ledgerhq/live-common/apps/types";
import { useGenuineCheck } from "@ledgerhq/live-common/hw/hooks/useGenuineCheck";
import { shouldForceFirmwareUpdate } from "@ledgerhq/live-common/device/use-cases/shouldForceFirmwareUpdate";
import { useGetLatestAvailableFirmware } from "@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware";
import Body from "./Body";
import TroubleshootingDrawer from "../TroubleshootingDrawer";
import SoftwareCheckAllowSecureChannelDrawer from "./SoftwareCheckAllowSecureChannelDrawer";
import { Status as SoftwareCheckStatus } from "../types";
import { getDeviceModel } from "@ledgerhq/devices";
import { openURL } from "~/renderer/linking";
import { setDrawer } from "~/renderer/drawers/Provider";
import UpdateFirmwareModal from "~/renderer/modals/UpdateFirmwareModal";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { initialStepId } from "~/renderer/screens/manager/FirmwareUpdate";
import ErrorDrawer from "./ErrorDrawer";
import DeviceNotGenuineDrawer from "./DeviceNotGenuineDrawer";
import { useTranslation } from "react-i18next";
import { TrackScreen } from "@shared/analytics-react";
import { track } from "@shared/analytics";
import { log } from "@ledgerhq/logs";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { FinalFirmware } from "@ledgerhq/types-live";
import { useNavigate } from "react-router";
import { NetworkDown } from "@ledgerhq/live-common/errors";
import { useNetworkState } from "@shared/network-status";
import { urls } from "~/config/urls";
import { normalizeGenuineCheckError } from "./normalizeGenuineCheckError";
import { useConnectManagerAction } from "~/renderer/hooks/useConnectAppAction";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { useFeature } from "@features/platform-feature-flags";
import { selectHasOsUpdates } from "@domain/entity-device-os-update";
import OnboardingOsUpdate from "LLD/features/OsUpdate/screens/OnboardingOsUpdate";
import { OsUpdateRecovery } from "LLD/features/OsUpdate/components/OsUpdateRecovery";
import { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { useResolveOsUpdates } from "LLD/features/OsUpdate/hooks/useResolveOsUpdates";
import { setLastSeenDeviceInfo } from "~/renderer/actions/settings";
import { getFirmwareUpdateAppsToReinstall } from "./getFirmwareUpdateAppsToReinstall";
import {
  resolveFirmwareUpdateCloseAction,
  resolveInstalledAppsForFirmwareUpdate,
  resolveListedAppsListingEffect,
} from "./firmwareUpdateAppsRestore";
import useTheme from "~/renderer/hooks/useTheme";
import { renderAllowManager } from "../../../DeviceAction/rendering";

export type Props = {
  onComplete: () => void;
  onGenuineCheckPassed: (deviceId: string) => void;
  device: Device;
  /**
   * Security checks re-run after a firmware update.
   * The difference between the first and subsequent runs is that:
   * - on the first run, the checks are started manually by a user action
   * - on the subsequent runs, the checks start automatically
   * - on the subsequent runs, the genuine check step is displayed as "validated",
   * but we still do that check in the background (optimistic strategy)
   * */
  isInitialRunOfSecurityChecks: boolean;
  restartChecksAfterUpdate: () => void;
  // Pulling this state out of the early security check component because it gets
  // unmounted when we restart the polling after the user interrupts an update."
  fwUpdateInterrupted: FinalFirmware | null;
  setFwUpdateInterrupted: (finalFirmware: FinalFirmware) => void;
  isDeviceConnected: boolean;
  onFirmwareUpdateClose: (appsToRestore: readonly string[]) => void;
  /** The new OS update flow reboots the device, which reconnects under a new id. */
  onOsUpdateRunningChange: (running: boolean, completed?: boolean) => void;
};

const commonDrawerProps = {
  forceDisableFocusTrap: true,
  preventBackdropClick: true,
};

/**
 * Component representing the early security checks step, which polls the current device state
 * to display correctly information about the onboarding to the user.
 * It has two steps:
 * - Genuine check
 * - Firmware update availibity check. If a firmware update is available, offers
 * the user to perform that update. Then the checks are restarted.
 */
const EarlySecurityChecks = ({
  onComplete,
  onGenuineCheckPassed,
  device,
  restartChecksAfterUpdate,
  isInitialRunOfSecurityChecks,
  setFwUpdateInterrupted,
  fwUpdateInterrupted,
  isDeviceConnected,
  onFirmwareUpdateClose,
  onOsUpdateRunningChange,
}: Props) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const whySecurityChecksUrl = useLocalizedUrl(urls.genuineCheck);
  const installedAppsRef = useRef<readonly InstalledItem[]>([]);
  const firmwareUpdateCompletedRef = useRef(false);
  const withAppsToReinstallRef = useRef(false);
  const themeType = useTheme().theme;

  const optimisticGenuineCheck = !isInitialRunOfSecurityChecks;
  const [genuineCheckStatus, setGenuineCheckStatus] = useState<SoftwareCheckStatus>(
    optimisticGenuineCheck ? SoftwareCheckStatus.optimisticCompleted : SoftwareCheckStatus.inactive,
  );
  const [firmwareUpdateStatus, setFirmwareUpdateStatus] = useState<SoftwareCheckStatus>(
    SoftwareCheckStatus.inactive,
  );
  const [availableFirmwareVersion, setAvailableFirmwareVersion] = useState<string>("");
  const navigate = useNavigate();

  const deviceId = device.deviceId ?? "";
  const deviceModelId = device.modelId;
  const productName = getDeviceModel(device.modelId).productName;

  const genuineCheckActive =
    genuineCheckStatus === SoftwareCheckStatus.active ||
    genuineCheckStatus === SoftwareCheckStatus.optimisticCompleted;

  const {
    genuineState,
    error: genuineCheckError,
    devicePermissionState,
    resetGenuineCheckState,
  } = useGenuineCheck({
    isHookEnabled: genuineCheckActive,
    deviceId,
    deviceName: device.deviceName ?? null,
  });

  const { isConnected } = useNetworkState();

  const {
    state: {
      deviceInfo,
      firmwareUpdateContext: latestFirmware,
      status,
      lockedDevice,
      error: getLatestAvailableFirmwareError,
    },
  } = useGetLatestAvailableFirmware({
    isHookEnabled: firmwareUpdateStatus === SoftwareCheckStatus.active,
    deviceId,
    deviceName: device.deviceName ?? null,
  });

  const isOsUpdatesFeatureEnabled = useFeature("ldmkOsUpdates")?.enabled ?? false;
  const isOsUpdatesEnabled = isOsUpdatesFeatureEnabled && deviceInfo != null;
  const isResolvingOsUpdates = useResolveOsUpdates({
    enabled: isOsUpdatesEnabled,
    ready: status === "available-firmware",
    device,
    deviceInfo,
  });
  const hasOsUpdates = useSelector(selectHasOsUpdates);
  const shouldUseOsUpdatesFlow = isOsUpdatesEnabled && hasOsUpdates;

  const [completionLoading, setCompletionLoading] = useState(false);
  const [shouldListInstalledApps, setShouldListInstalledApps] = useState(false);

  // Keep check state bound to device identity. See DONJON-1409.
  const previousDeviceIdRef = useRef(device.deviceId);
  useEffect(() => {
    if (previousDeviceIdRef.current === device.deviceId) return;
    previousDeviceIdRef.current = device.deviceId;

    log("EarlySecurityCheck", "Device identity changed, resetting checks");
    resetGenuineCheckState();
    setGenuineCheckStatus(SoftwareCheckStatus.inactive);
    setFirmwareUpdateStatus(SoftwareCheckStatus.inactive);
    setAvailableFirmwareVersion("");
    setCompletionLoading(false);
    setShouldListInstalledApps(false);
    installedAppsRef.current = [];
    firmwareUpdateCompletedRef.current = false;
    withAppsToReinstallRef.current = false;
    setDrawer();
  }, [device.deviceId, resetGenuineCheckState]);

  const managerAction = useConnectManagerAction();
  const listInstalledAppsRequest = useMemo(
    () => (shouldListInstalledApps ? {} : { cancelExecution: true }),
    [shouldListInstalledApps],
  );
  const listAppsState = managerAction.useHook(device, listInstalledAppsRequest);
  const { result: listedAppsResult, isLoading: isListingInstalledApps } = listAppsState;
  const isAllowManagerOpen =
    shouldListInstalledApps &&
    listAppsState.allowManagerRequested &&
    !listAppsState.allowManagerGranted &&
    !listedAppsResult;

  const handleCompletion = () => {
    setCompletionLoading(true);
    onComplete();
  };

  const closeFwUpdateDrawer = useCallback(() => {
    setDrawer();
  }, []);

  const setFirmwareUpdateCompleted = useCallback((completed: boolean) => {
    firmwareUpdateCompletedRef.current = completed;
  }, []);

  const openOsUpdateDrawer = useCallback(() => {
    if (!latestFirmware) return;

    const leaveOsUpdate = (completed: boolean) => {
      onOsUpdateRunningChange(false, completed);
      closeFwUpdateDrawer();
      setFwUpdateInterrupted(latestFirmware.final);
      if (completed) firmwareUpdateCompletedRef.current = true;
      restartChecksAfterUpdate();
    };

    onOsUpdateRunningChange(true);

    setDrawer(
      OnboardingOsUpdate,
      { device, onLeave: leaveOsUpdate, onDismiss: () => onOsUpdateRunningChange(false) },
      {
        preventBackdropClick: true,
        forceDisableFocusTrap: true,
        withPaddingTop: false,
        onRequestClose: undefined,
      },
    );
  }, [
    closeFwUpdateDrawer,
    device,
    latestFirmware,
    onOsUpdateRunningChange,
    restartChecksAfterUpdate,
    setFwUpdateInterrupted,
  ]);

  const openOsuRecoveryDrawer = useCallback(() => {
    const leaveRecovery = () => {
      onOsUpdateRunningChange(false);
      closeFwUpdateDrawer();
      restartChecksAfterUpdate();
    };

    onOsUpdateRunningChange(true);

    setDrawer(
      OsUpdateRecovery,
      {
        device,
        mode: OsUpdateFlowMode.OSU_RESUME,
        onDone: leaveRecovery,
        onDismiss: () => onOsUpdateRunningChange(false),
      },
      {
        preventBackdropClick: true,
        forceDisableFocusTrap: true,
        withPaddingTop: false,
        onRequestClose: undefined,
      },
    );
  }, [closeFwUpdateDrawer, device, onOsUpdateRunningChange, restartChecksAfterUpdate]);

  const openFirmwareUpdateDrawer = useCallback(
    (installed: readonly InstalledItem[]) => {
      if (!deviceInfo || !latestFirmware) return;

      installedAppsRef.current = installed;
      firmwareUpdateCompletedRef.current = false;
      const modal = deviceInfo.isOSU ? "install" : "disclaimer";
      const stepId = initialStepId({ device, deviceInfo });
      const withAppsToReinstall = getFirmwareUpdateAppsToReinstall(
        installed,
        deviceInfo,
        device.modelId,
      );
      withAppsToReinstallRef.current = withAppsToReinstall;

      dispatch(
        setLastSeenDeviceInfo({
          lastSeenDevice: {
            modelId: device.modelId,
            deviceInfo,
            apps: installed.map(({ name, version }) => ({ name, version })),
          },
          latestFirmware,
          source: "sync_onboarding",
        }),
      );

      const handleSuccessfulFirmwareUpdateClose = () => {
        closeFwUpdateDrawer();
        setFwUpdateInterrupted(latestFirmware.final);

        const closeAction = resolveFirmwareUpdateCloseAction(
          firmwareUpdateCompletedRef.current,
          withAppsToReinstallRef.current,
          installedAppsRef.current,
        );
        if (closeAction.type === "restoreApps") {
          onFirmwareUpdateClose(closeAction.apps);
          return;
        }

        restartChecksAfterUpdate();
      };

      setDrawer(
        UpdateFirmwareModal,
        {
          withAppsToReinstall,
          withResetStep: manager.firmwareUpdateNeedsLegacyBlueResetInstructions(
            deviceInfo,
            device.modelId,
          ),
          onDrawerClose: handleSuccessfulFirmwareUpdateClose,
          onRequestClose: () => {
            closeFwUpdateDrawer();
            setFwUpdateInterrupted(latestFirmware.final);
            restartChecksAfterUpdate();
          },
          status: modal,
          stepId,
          firmware: latestFirmware,
          deviceInfo,
          device,
          deviceModelId: deviceModelId,
          installed,
          setFirmwareUpdateCompleted,
          finalStepSuccessDescription: t(
            "syncOnboarding.manual.softwareCheckContent.firmwareUpdate.finalStepSuccessDescription",
          ),
          finalStepSuccessButtonLabel: t(
            "syncOnboarding.manual.softwareCheckContent.firmwareUpdate.finalStepSuccessButtonLabel",
          ),
          finalStepSuccessButtonOnClick: handleSuccessfulFirmwareUpdateClose,
        },
        {
          preventBackdropClick: true,
          forceDisableFocusTrap: true,
          withPaddingTop: false,
          onRequestClose: undefined,
        },
      );
    },
    [
      closeFwUpdateDrawer,
      device,
      deviceInfo,
      deviceModelId,
      dispatch,
      latestFirmware,
      onFirmwareUpdateClose,
      restartChecksAfterUpdate,
      setFirmwareUpdateCompleted,
      setFwUpdateInterrupted,
      t,
    ],
  );

  const startFirmwareUpdate = useCallback(() => {
    if (isOsUpdatesEnabled && deviceInfo?.isOSU) {
      openOsuRecoveryDrawer();
      return;
    }
    if (shouldUseOsUpdatesFlow) {
      openOsUpdateDrawer();
      return;
    }

    const installedAppsResolution = resolveInstalledAppsForFirmwareUpdate(
      installedAppsRef.current,
      listedAppsResult?.installed,
      deviceInfo,
    );
    if (installedAppsResolution.type === "ready") {
      openFirmwareUpdateDrawer(installedAppsResolution.installed);
      return;
    }

    setShouldListInstalledApps(true);
  }, [
    deviceInfo,
    listedAppsResult?.installed,
    isOsUpdatesEnabled,
    openFirmwareUpdateDrawer,
    openOsuRecoveryDrawer,
    openOsUpdateDrawer,
    shouldUseOsUpdatesFlow,
  ]);

  useEffect(() => {
    const listingEffect = resolveListedAppsListingEffect(
      shouldListInstalledApps,
      listAppsState.error,
      installedAppsRef.current,
      listedAppsResult?.installed,
    );

    if (listingEffect.type === "noop") return;

    setShouldListInstalledApps(false);
    if (listingEffect.type === "openWithListed") {
      installedAppsRef.current = listingEffect.installed;
    }
    openFirmwareUpdateDrawer(listingEffect.installed);
  }, [listAppsState.error, listedAppsResult, openFirmwareUpdateDrawer, shouldListInstalledApps]);

  useEffect(() => {
    if (devicePermissionState === "refused") {
      setGenuineCheckStatus(SoftwareCheckStatus.cancelled);
    }

    if (genuineState === "non-genuine") {
      setGenuineCheckStatus(SoftwareCheckStatus.notGenuine);
    }

    if (genuineState === "genuine") {
      setGenuineCheckStatus(SoftwareCheckStatus.completed);
    }

    if (genuineCheckStatus === SoftwareCheckStatus.completed) {
      setFirmwareUpdateStatus(SoftwareCheckStatus.active);
    }
  }, [genuineCheckStatus, genuineState, devicePermissionState, genuineCheckError]);

  useEffect(() => {
    if (genuineState === "genuine") onGenuineCheckPassed(deviceId);
  }, [genuineState, deviceId, onGenuineCheckPassed]);

  useEffect(() => {
    /**
     * for infinite loop firmware, we arbitrarily decide that the il2 -> il0
     * path does not exist. It allows testing this flow without being stuck
     * in an infinite loop (UX wise)
     * */
    const isIL2firmware = deviceInfo?.version.endsWith("-il2");
    const isIL0firmwareAvailable = latestFirmware?.final?.name?.endsWith("-il0");
    const shouldPretendNoAvailableFirmware = isIL2firmware && isIL0firmwareAvailable;

    if (firmwareUpdateStatus !== SoftwareCheckStatus.active) return;

    if (
      (shouldPretendNoAvailableFirmware && status === "available-firmware") ||
      status === "no-available-firmware"
    ) {
      setFirmwareUpdateStatus(SoftwareCheckStatus.completed);
      setAvailableFirmwareVersion("");
    } else if (status === "available-firmware") {
      setAvailableFirmwareVersion(latestFirmware?.final.name || "");
      setFirmwareUpdateStatus(SoftwareCheckStatus.updateAvailable);
    }
  }, [
    firmwareUpdateStatus,
    status,
    genuineCheckStatus,
    latestFirmware,
    deviceInfo?.version,
    getLatestAvailableFirmwareError,
  ]);

  // at this step we can't have an unlocked device; it's inevitably disconnected
  const disconnectedDeviceModalIsOpen =
    (devicePermissionState === "unlock-needed" && genuineCheckActive) ||
    (lockedDevice && firmwareUpdateStatus === SoftwareCheckStatus.active);

  const allowSecureChannelIsOpen =
    devicePermissionState === "requested" &&
    (genuineCheckActive || firmwareUpdateStatus === SoftwareCheckStatus.active) &&
    isDeviceConnected;

  const notGenuineIsOpen = genuineCheckStatus === SoftwareCheckStatus.notGenuine;

  /** Opening and closing of drawers */
  useEffect(() => {
    if (disconnectedDeviceModalIsOpen) {
      setDrawer(
        TroubleshootingDrawer,
        {
          lastKnownDeviceId: deviceModelId,
          onClose: () => {
            resetGenuineCheckState();
            navigate("/onboarding/select-device");
          },
        },
        commonDrawerProps,
      );
    } else if (genuineCheckError) {
      setGenuineCheckStatus(SoftwareCheckStatus.failed);
      setDrawer(
        ErrorDrawer,
        {
          onClickRetry: () => {
            resetGenuineCheckState();
            setGenuineCheckStatus(SoftwareCheckStatus.active);
          },
          error: normalizeGenuineCheckError(genuineCheckError),
        },
        commonDrawerProps,
      );
    } else if (allowSecureChannelIsOpen) {
      // FIXME: drawer is non closeable so we have to handle device disconnection
      setDrawer(
        SoftwareCheckAllowSecureChannelDrawer,
        {
          deviceModelId,
        },
        commonDrawerProps,
      );
    } else if (notGenuineIsOpen) {
      setDrawer(
        DeviceNotGenuineDrawer,
        {
          productName,
        },
        commonDrawerProps,
      );
    } else if (isConnected === false && genuineCheckStatus !== SoftwareCheckStatus.inactive) {
      setDrawer(
        ErrorDrawer,
        {
          onClickRetry: () => {
            resetGenuineCheckState();
            setGenuineCheckStatus(SoftwareCheckStatus.active);
          },
          error: normalizeGenuineCheckError(new NetworkDown()),
        },
        commonDrawerProps,
      );
    } else if (
      getLatestAvailableFirmwareError &&
      !(
        getLatestAvailableFirmwareError.type === "SharedError" &&
        // If the current error triggered a retry attempt, does not display failure
        getLatestAvailableFirmwareError.retrying
      )
    ) {
      log(
        "EarlySecurityCheck",
        "Failed to retrieve latest firmware version with error:",
        getLatestAvailableFirmwareError.name,
      );
      setFirmwareUpdateStatus(SoftwareCheckStatus.failed);
      setDrawer(
        ErrorDrawer,
        {
          onClickRetry: () => {
            setFirmwareUpdateStatus(SoftwareCheckStatus.active);
          },
          error: { message: "Unknown error", ...getLatestAvailableFirmwareError },
          closeable: true,
        },
        { forceDisableFocusTrap: true },
      );
    }
    return () => setDrawer();
  }, [
    allowSecureChannelIsOpen,
    deviceModelId,
    genuineCheckError,
    getLatestAvailableFirmwareError,
    disconnectedDeviceModalIsOpen,
    notGenuineIsOpen,
    productName,
    resetGenuineCheckState,
    navigate,
    isConnected,
    genuineCheckStatus,
  ]);

  const forceFirmwareUpdate =
    deviceInfo?.version !== undefined &&
    shouldForceFirmwareUpdate({
      currentVersion: deviceInfo.version,
      deviceModelId,
    });

  return (
    <Flex flex={1} flexDirection="column" alignItems="center" marginTop="64px">
      <Popin isOpen={isAllowManagerOpen}>
        {renderAllowManager({ modelId: deviceModelId, type: themeType })}
      </Popin>
      {isInitialRunOfSecurityChecks && (
        <TrackScreen category="Genuine check and OS update check start" />
      )}
      {isInitialRunOfSecurityChecks && genuineCheckStatus === SoftwareCheckStatus.cancelled && (
        <TrackScreen category="Error: user declined genuine check on their device" />
      )}
      {isInitialRunOfSecurityChecks && genuineCheckStatus === SoftwareCheckStatus.completed && (
        <TrackScreen category="The genuine check is successful" />
      )}
      {genuineCheckStatus === SoftwareCheckStatus.completed &&
        firmwareUpdateStatus === SoftwareCheckStatus.completed && (
          <TrackScreen category="The device is genuine and up to date" />
        )}
      {firmwareUpdateStatus === SoftwareCheckStatus.updateAvailable && (
        <TrackScreen category="Download OS update" />
      )}
      <Body
        genuineCheckStatus={
          genuineCheckStatus === SoftwareCheckStatus.optimisticCompleted
            ? SoftwareCheckStatus.completed
            : genuineCheckStatus
        }
        firmwareUpdateStatus={
          genuineCheckStatus === SoftwareCheckStatus.optimisticCompleted
            ? SoftwareCheckStatus.active
            : firmwareUpdateStatus
        }
        availableFirmwareVersion={availableFirmwareVersion}
        modelName={productName}
        updateInterrupted={latestFirmware?.final.id === fwUpdateInterrupted?.id}
        updateSkippable={!forceFirmwareUpdate}
        onClickStartChecks={() => {
          track("button_clicked2", { button: "Start checks" });
          setGenuineCheckStatus(SoftwareCheckStatus.active);
          resetGenuineCheckState();
        }}
        onClickWhyPerformSecurityChecks={() => {
          track("button_clicked2", { button: "Why perform these security checks" });
          openURL(whySecurityChecksUrl);
        }}
        onClickResumeGenuineCheck={() => {
          track("button_clicked2", { button: "Resume genuine check" });
          setGenuineCheckStatus(SoftwareCheckStatus.active);
          resetGenuineCheckState();
        }}
        onClickViewUpdate={() => {
          track("button_clicked2", { button: "View update" });
          startFirmwareUpdate();
        }}
        isPreparingFirmwareUpdate={
          (isResolvingOsUpdates || (shouldListInstalledApps && isListingInstalledApps)) &&
          firmwareUpdateStatus === SoftwareCheckStatus.updateAvailable
        }
        onClickSkipUpdate={() => {
          track("button_clicked2", { button: "Skip update" });
          handleCompletion();
        }}
        onClickContinueToSetup={() => {
          track("button_clicked2", { button: "Continue to setup" });
          handleCompletion();
        }}
        onClickRetryUpdate={() => {
          setFirmwareUpdateStatus(SoftwareCheckStatus.active);
        }}
        loading={completionLoading}
      />
    </Flex>
  );
};

export default EarlySecurityChecks;
