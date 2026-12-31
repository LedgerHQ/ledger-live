import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Flex, InfiniteLoader } from "@ledgerhq/react-ui";
import { useSelector } from "LLD/hooks/redux";
import { log } from "@ledgerhq/logs";
import { Result } from "@ledgerhq/live-common/hw/actions/manager";
import { useOnboardingStatePolling } from "@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling";
import { useToggleOnboardingEarlyCheck } from "@ledgerhq/live-common/deviceSDK/hooks/useToggleOnboardingEarlyChecks";
import { OnboardingStep } from "@ledgerhq/live-common/hw/extractOnboardingState";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { DeviceModelId } from "@ledgerhq/devices";
import { stringToDeviceModelId } from "@ledgerhq/devices/helpers";
import { getCurrentDevice } from "~/renderer/reducers/devices";
import Header from "./Header";
import SyncOnboardingCompanion from "LLD/features/Onboarding/screens/SyncOnboardingCompanion";
import EarlySecurityChecks from "./EarlySecurityChecks";
import { setDrawer } from "~/renderer/drawers/Provider";
import ExitChecksDrawer from "./EarlySecurityChecks/ExitChecksDrawer";
import { renderError } from "../../DeviceAction/rendering";
import { useTranslation } from "react-i18next";
import { useChangeLanguagePrompt } from "./EarlySecurityChecks/useChangeLanguagePrompt";
import DeviceAction from "../../DeviceAction";
import TroubleshootingDrawer from "./TroubleshootingDrawer";
import LockedDeviceDrawer from "./LockedDeviceDrawer";
import { FinalFirmware } from "@ledgerhq/types-live";
import { useConnectManagerAction } from "~/renderer/hooks/useConnectAppAction";
import InstallSetOfApps from "~/renderer/components/OnboardingAppInstall/InstallSetOfApps";
import { resolveAppsRestoreTrigger } from "./EarlySecurityChecks/firmwareUpdateAppsRestore";
import { OsUpdateRecoveryHost } from "LLD/features/OsUpdate/components/OsUpdateRecoveryHost";

const POLLING_PERIOD_MS = 1000;
const DESYNC_TIMEOUT_MS = 20000;

export type SyncOnboardingScreenProps = {
  /**
   * A device model used to render the animation and text.
   * Needed because the device object can be null if disconnected.
   *
   * Should be DeviceModelId. react-router 5 seems to only handle [K in keyof Params]?: string props
   */
  deviceModelId: string;
};

/**
 * Synchronous onboarding screen composed of the "early security/onboarding checks" step and the "synchronous companion" step
 *
 * This screen polls the state of the device to:
 * - toggle the onboarding early checks (enter/exit) on the device if needed
 * - know which steps it should display
 */
const SyncOnboardingScreen: React.FC<SyncOnboardingScreenProps> = ({
  deviceModelId: strDeviceModelId,
}) => {
  const action = useConnectManagerAction();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement | null>(null);
  const device = useSelector(getCurrentDevice);
  const deviceModelId = stringToDeviceModelId(strDeviceModelId, DeviceModelId.stax);

  const [mustRecoverIfBootloader, setMustRecoverIfBootloader] = useState(true);
  const [isBootloader, setIsBootloader] = useState(false);
  // Needed because `device` object can be null or changed if disconnected/reconnected
  const [lastSeenDevice, setLastSeenDevice] = useState<Device | null>(device ?? null);
  // Tracks the connected device's identity across renders. See DONJON-1409.
  const previousDeviceIdRef = useRef<string | null>(device?.deviceId ?? null);
  // The OS update reboots the device, which reconnects under a new id: the flow must not be reset.
  const isOsUpdateRunningRef = useRef(false);
  const latestDeviceRef = useRef(device);
  useEffect(() => {
    latestDeviceRef.current = device;
  }, [device]);

  // Only the device that passed the genuine check may run the companion. See DONJON-1409.
  const [verifiedDeviceId, setVerifiedDeviceId] = useState<string | null>(null);
  const isLastSeenDeviceVerified = !!lastSeenDevice && lastSeenDevice.deviceId === verifiedDeviceId;

  const [isTroubleshootingDrawerOpen, setTroubleshootingDrawerOpen] = useState<boolean>(false);

  const [currentStep, setCurrentStep] = useState<"loading" | "early-security-check" | "companion">(
    "loading",
  );
  const [companionStep, setCompanionStep] = useState<"first-step" | "second-step">("first-step");
  const [isPollingOn, setIsPollingOn] = useState<boolean>(true);
  const [toggleOnboardingEarlyCheckType, setToggleOnboardingEarlyCheckType] = useState<
    null | "enter" | "exit"
  >(null);
  const [fwUpdateInterrupted, setFwUpdateInterrupted] = useState<FinalFirmware | null>(null);
  const [appsToRestoreAfterFwUpdate, setAppsToRestoreAfterFwUpdate] = useState<string[]>([]);
  const [isRestoringAppsAfterFwUpdate, setIsRestoringAppsAfterFwUpdate] = useState(false);

  // True when the device reported isOnboarded=true during polling, or when the ESC was forced
  // for an unverified device. Used to bypass the exit toggle after ESC (the device was never
  // put into ESC mode via toggle).
  const [deviceDetectedOnboarded, setDeviceDetectedOnboarded] = useState<boolean>(false);

  /* The early security checks are run again after a firmware update. */
  const [isInitialRunOfSecurityChecks, setIsInitialRunOfSecurityChecks] = useState(true);

  const {
    onboardingState,
    allowedError,
    fatalError,
    lockedDevice,
    resetStates: resetPollingStates,
  } = useOnboardingStatePolling({
    device: lastSeenDevice,
    pollingPeriodMs: POLLING_PERIOD_MS,
    stopPolling: !isPollingOn || isBootloader,
  });

  const { state: toggleOnboardingEarlyCheckState } = useToggleOnboardingEarlyCheck({
    deviceId: lastSeenDevice?.deviceId ?? "",
    deviceName: lastSeenDevice?.deviceName ?? null,
    toggleType: toggleOnboardingEarlyCheckType,
  });

  // Called when the ESC is complete
  const notifyOnboardingEarlyCheckEnded = useCallback(() => {
    if (deviceDetectedOnboarded) {
      // The device was not put into ESC mode via the toggle APDU, so there is
      // nothing to exit. Go directly to the companion step.
      setCurrentStep("companion");
    } else {
      setToggleOnboardingEarlyCheckType("exit");
    }
  }, [deviceDetectedOnboarded]);

  // Called when the companion component thinks the device is not in a correct state anymore
  const notifyOnboardingEarlyCheckShouldReset = useCallback(() => {
    setIsPollingOn(true);
    setCurrentStep("loading");
    resetPollingStates();
    setMustRecoverIfBootloader(true);
  }, [resetPollingStates]);

  const resetForNewDevice = useCallback(() => {
    // Device identity changed since the last render. See DONJON-1409.
    log("SyncOnboarding", "Device identity changed, resetting onboarding state");
    notifyOnboardingEarlyCheckShouldReset();
    setVerifiedDeviceId(null);
    setIsInitialRunOfSecurityChecks(true);
    setDeviceDetectedOnboarded(false);
    setFwUpdateInterrupted(null);
    setAppsToRestoreAfterFwUpdate([]);
    setIsRestoringAppsAfterFwUpdate(false);
    setToggleOnboardingEarlyCheckType(null);
  }, [notifyOnboardingEarlyCheckShouldReset]);

  useEffect(() => {
    if (!device || isOsUpdateRunningRef.current) return;

    const previousDeviceId = previousDeviceIdRef.current;
    const deviceChanged = previousDeviceId !== null && previousDeviceId !== device.deviceId;
    previousDeviceIdRef.current = device.deviceId;

    setLastSeenDevice(device);

    if (deviceChanged) resetForNewDevice();
  }, [device, resetForNewDevice]);

  // Reads the latest device through a ref: the update flow calls this long after it was opened.
  const handleOsUpdateRunningChange = useCallback(
    (running: boolean, completed = false) => {
      isOsUpdateRunningRef.current = running;
      const reconnectedDevice = latestDeviceRef.current;
      if (running || !reconnectedDevice) return;

      const previousDeviceId = previousDeviceIdRef.current;
      previousDeviceIdRef.current = reconnectedDevice.deviceId;
      setLastSeenDevice(reconnectedDevice);
      if (reconnectedDevice.deviceId === previousDeviceId) return;

      // Leaving without updating may follow a device swap: the onboarding starts over. Either way the
      // new id stays unverified until the checks restarted after the flow pass on it.
      if (!completed) resetForNewDevice();
    },
    [resetForNewDevice],
  );

  const restartChecksAfterUpdate = useCallback(() => {
    setIsInitialRunOfSecurityChecks(false);
    notifyOnboardingEarlyCheckShouldReset();
  }, [notifyOnboardingEarlyCheckShouldReset]);

  const handleFirmwareUpdateClose = useCallback(
    (appsToRestore: readonly string[]) => {
      const restoreTrigger = resolveAppsRestoreTrigger(appsToRestore);
      if (restoreTrigger.type === "startRestore") {
        setAppsToRestoreAfterFwUpdate(restoreTrigger.apps);
        setIsRestoringAppsAfterFwUpdate(true);
        return;
      }

      restartChecksAfterUpdate();
    },
    [restartChecksAfterUpdate],
  );

  const handleAppsRestoreComplete = useCallback(() => {
    setIsRestoringAppsAfterFwUpdate(false);
    setAppsToRestoreAfterFwUpdate([]);
    restartChecksAfterUpdate();
  }, [restartChecksAfterUpdate]);

  // The reinstall is best-effort: failing to restore apps should not block onboarding,
  // but the failure needs to be observable instead of being silently swallowed.
  const handleAppsRestoreError = useCallback(
    (error: Error) => {
      log("EarlySecurityCheck", "Failed to reinstall apps after firmware update:", error);
      handleAppsRestoreComplete();
    },
    [handleAppsRestoreComplete],
  );

  useEffect(() => {
    if (lockedDevice) {
      setDrawer(
        LockedDeviceDrawer,
        {
          deviceModelId,
        },
        {
          forceDisableFocusTrap: true,
          preventBackdropClick: true,
        },
      );
    } else if (isTroubleshootingDrawerOpen) {
      setDrawer(
        TroubleshootingDrawer,
        {
          lastKnownDeviceId: deviceModelId,
          onClose: () => {
            navigate("/onboarding/select-device");
            setDrawer();
          },
        },
        {
          forceDisableFocusTrap: true,
          onRequestClose: () => {
            navigate("/onboarding/select-device");
          },
        },
      );
    }
    return () => setDrawer();
  }, [deviceModelId, navigate, isTroubleshootingDrawerOpen, lockedDevice]);

  // Handles current step and toggling onboarding early check logics
  useEffect(() => {
    if (!onboardingState) {
      return;
    }
    const { currentOnboardingStep, isOnboarded } = onboardingState;

    if (
      !isOnboarded &&
      [
        OnboardingStep.WelcomeScreen1,
        OnboardingStep.WelcomeScreen2,
        OnboardingStep.WelcomeScreen3,
        OnboardingStep.WelcomeScreen4,
        OnboardingStep.WelcomeScreenReminder,
      ].includes(currentOnboardingStep)
    ) {
      setIsPollingOn(false);
      setToggleOnboardingEarlyCheckType("enter");
    } else if (!isOnboarded && currentOnboardingStep === OnboardingStep.OnboardingEarlyCheck) {
      setIsPollingOn(false);
      // Resets the `useToggleOnboardingEarlyCheck` hook. Avoids having a case where for ex
      // check type == "exit" and toggle status still being == "success" from the previous toggle
      setToggleOnboardingEarlyCheckType(null);
      setCurrentStep("early-security-check");
      setMustRecoverIfBootloader(false);
    } else if (isOnboarded) {
      // Device reports itself as already onboarded, force the ESC so the genuine check always
      // runs. We skip the toggle APDU because the device is not in its onboarding state machine.
      setIsPollingOn(false);
      setToggleOnboardingEarlyCheckType(null);
      setDeviceDetectedOnboarded(true);
      setCurrentStep("early-security-check");
      setMustRecoverIfBootloader(false);
    } else {
      setIsPollingOn(false);
      setCurrentStep("companion");
    }
  }, [onboardingState]);

  useEffect(() => {
    if (currentStep !== "companion" || isLastSeenDeviceVerified) return;
    log("SyncOnboarding", "Device not verified, forcing the early security checks");
    setDeviceDetectedOnboarded(true);
    setCurrentStep("early-security-check");
    setMustRecoverIfBootloader(false);
  }, [currentStep, isLastSeenDeviceVerified]);

  // A fatal error during polling triggers directly an error message
  useEffect(() => {
    if (fatalError?.name === "UnexpectedBootloader") {
      setIsBootloader(true);
    } else if (fatalError) {
      setIsPollingOn(false);
      setTroubleshootingDrawerOpen(true);
    }
  }, [fatalError]);

  // An allowed error during polling (which makes the polling retry) only triggers an error message after a timeout
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    if (allowedError && allowedError?.name !== "LockedDeviceError") {
      timeout = setTimeout(() => {
        setIsPollingOn(false);
        setTroubleshootingDrawerOpen(true);
      }, DESYNC_TIMEOUT_MS);
    }

    return () => {
      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, [allowedError]);

  // Handles onboarding early check toggle result
  useEffect(() => {
    if (toggleOnboardingEarlyCheckState.toggleStatus === "none") return;

    if (toggleOnboardingEarlyCheckState.toggleStatus === "failure") {
      // If an error occurred during the toggling the safe backup is to bring the device to the "companion" step
      // This will happen for older firmware that does not handle this new action.
      setToggleOnboardingEarlyCheckType(null);
      setCurrentStep("companion");
    }

    // After a successful "enter" or "exit", the polling is restarted to know the device state
    if (
      toggleOnboardingEarlyCheckType !== null &&
      toggleOnboardingEarlyCheckState.toggleStatus === "success"
    ) {
      // Resets the toggle hook
      setToggleOnboardingEarlyCheckType(null);
      setIsPollingOn(true);
      // Not setting the `currentStep` to "loading" here to avoid UI flash
    }
  }, [toggleOnboardingEarlyCheckState, toggleOnboardingEarlyCheckType]);

  useChangeLanguagePrompt({
    device: currentStep === "early-security-check" && device ? device : undefined,
  });

  const onLostDevice = useCallback(() => {
    setTroubleshootingDrawerOpen(true);
  }, []);

  const isEarlySecurityChecks = currentStep === "early-security-check" && lastSeenDevice;

  const handleClose = useCallback(() => {
    const exit = () => navigate("/onboarding/select-device");
    if (isEarlySecurityChecks) {
      setDrawer(
        ExitChecksDrawer,
        {
          onClose: () => setDrawer(),
          onClickExit: () => {
            exit();
            setDrawer();
          },
          deviceModelId,
        },
        { forceDisableFocusTrap: true },
      );
    } else {
      exit();
    }
  }, [deviceModelId, navigate, isEarlySecurityChecks]);

  const [contentScroll, setContentScroll] = useState(0);

  const onContentScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { currentTarget } = e;
    if (currentTarget instanceof HTMLDivElement) {
      const scrollTop = currentTarget.scrollTop;
      setContentScroll(scrollTop);
    }
  };

  let stepContent = (
    <Flex height="100%" width="100%" justifyContent="center" alignItems="center">
      <InfiniteLoader />
    </Flex>
  );

  const error = fatalError || allowedError;
  if (currentStep !== "companion" && error !== null) {
    stepContent = (
      <Flex height="100%" width="100%" justifyContent="center" alignItems="center">
        {renderError({
          t,
          device,
          error,
          onRetry: isPollingOn ? undefined : notifyOnboardingEarlyCheckShouldReset,
        })}
      </Flex>
    );
  } else if (isRestoringAppsAfterFwUpdate && lastSeenDevice && isLastSeenDeviceVerified) {
    stepContent = (
      <Flex height="100%" width="100%" justifyContent="center" alignItems="center" px={8}>
        <Flex width="100%" maxWidth="432px">
          <InstallSetOfApps
            device={lastSeenDevice}
            dependencies={appsToRestoreAfterFwUpdate}
            setHeaderLoader={() => {}}
            onComplete={handleAppsRestoreComplete}
            onCancel={handleAppsRestoreComplete}
            onError={handleAppsRestoreError}
          />
        </Flex>
      </Flex>
    );
  } else if (currentStep === "early-security-check" && lastSeenDevice) {
    stepContent = (
      <EarlySecurityChecks
        key={lastSeenDevice.deviceId}
        device={lastSeenDevice}
        isDeviceConnected={!!device}
        onComplete={notifyOnboardingEarlyCheckEnded}
        onGenuineCheckPassed={setVerifiedDeviceId}
        restartChecksAfterUpdate={restartChecksAfterUpdate}
        onFirmwareUpdateClose={handleFirmwareUpdateClose}
        onOsUpdateRunningChange={handleOsUpdateRunningChange}
        isInitialRunOfSecurityChecks={isInitialRunOfSecurityChecks}
        setFwUpdateInterrupted={setFwUpdateInterrupted}
        fwUpdateInterrupted={fwUpdateInterrupted}
      />
    );
  } else if (currentStep === "companion" && lastSeenDevice && isLastSeenDeviceVerified) {
    stepContent = (
      <SyncOnboardingCompanion
        key={lastSeenDevice.deviceId}
        device={lastSeenDevice}
        notifySyncOnboardingShouldReset={notifyOnboardingEarlyCheckShouldReset}
        onLostDevice={onLostDevice}
        parentRef={ref}
        setCompanionStep={setCompanionStep}
      />
    );
  }

  const onDeviceActionResult = useCallback(({ deviceInfo: { isBootloader } }: Result) => {
    setIsBootloader(isBootloader);
  }, []);

  return (
    <Flex
      ref={ref}
      width="100%"
      height="100%"
      overflow="scroll"
      flexDirection="column"
      justifyContent="flex-start"
      onScroll={onContentScroll}
    >
      {isBootloader && mustRecoverIfBootloader ? (
        /**
         * In case a firmware update gets interrupted and the device is in
         * Bootloader mode, we display this device action which will prompt the
         * user to finish the update.
         * */
        <OsUpdateRecoveryHost>
          <DeviceAction
            onResult={onDeviceActionResult}
            action={action}
            request={null}
            readOnlyModeExitSource="sync_onboarding"
          />
        </OsUpdateRecoveryHost>
      ) : (
        <>
          <Header
            onClose={handleClose}
            displayTitle={currentStep === "companion" && lastSeenDevice && contentScroll > 30}
            companionStep={companionStep}
          />
          {stepContent}
        </>
      )}
    </Flex>
  );
};

export default SyncOnboardingScreen;
