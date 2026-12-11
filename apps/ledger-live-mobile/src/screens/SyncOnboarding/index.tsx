import { track } from "@shared/analytics";
import React, { useCallback, useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { InfiniteLoader, Flex } from "@ledgerhq/native-ui";
import { useOnboardingStatePolling } from "@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling";
import { OnboardingStep } from "@ledgerhq/live-common/hw/extractOnboardingState";
import { useToggleOnboardingEarlyCheck } from "@ledgerhq/live-common/deviceSDK/hooks/useToggleOnboardingEarlyChecks";
import { log } from "@ledgerhq/logs";
import { useFeature } from "@features/platform-feature-flags";
import { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { getDeviceModel } from "@ledgerhq/devices";
import { NORMAL_DESYNC_OVERLAY_DISPLAY_DELAY_MS } from "./constants";
import { EarlySecurityCheck } from "./EarlySecurityCheck";
import DesyncDrawer from "./DesyncDrawer";
import EarlySecurityCheckMandatoryDrawer from "./EarlySecurityCheckMandatoryDrawer";
import { PlainOverlay } from "LLM/features/Onboarding/screens/SyncOnboardingCompanion/components/DesyncOverlay";
import UnlockDeviceDrawer from "~/components/UnlockDeviceDrawer";
import AutoRepairDrawer from "./AutoRepairDrawer";
import { returnToPreviousScreen } from "./returnToPreviousScreen";
import { leaveToDeviceSelection } from "./leaveToDeviceSelection";
import { type SyncOnboardingScreenProps } from "LLM/features/Onboarding/screens/SyncOnboardingCompanion/types";
import { useIsFocused, useNavigation } from "@react-navigation/core";
import TwoStepSyncOnboardingCompanion from "LLM/features/Onboarding/screens/SyncOnboardingCompanion/components/TwoStepSyncOnboardingCompanion";
import { NavigationHeaderBackButton } from "~/components/NavigationHeaderBackButton";
import { NavigatorName, ScreenName } from "~/const";
import { RootNavigation } from "~/components/RootNavigator/types/helpers";
import { hasCompletedOnboardingSelector } from "~/reducers/settings";
import { useSelector } from "~/context/hooks";
import type { UpdateStep } from "~/screens/FirmwareUpdate";

const POLLING_PERIOD_MS = 1000;
const DESYNC_TIMEOUT_MS = 20000;

/**
 * Synchronous onboarding screen composed of the "early security/onboarding checks" step and the "synchronous companion" step
 *
 * This screen polls the state of the device to:
 * - toggle the onboarding early checks (enter/exit) on the device if needed
 * - know which steps it should display
 */
export const SyncOnboarding = ({ navigation, route }: SyncOnboardingScreenProps) => {
  const rootNavigation = useNavigation<RootNavigation>();
  const hasCompletedOnboarding = useSelector(hasCompletedOnboardingSelector);

  const { device, backReturnsToPrevious } = route.params;
  const [currentStep, setCurrentStep] = useState<"loading" | "early-security-check" | "companion">(
    "loading",
  );
  const [isPollingOn, setIsPollingOn] = useState<boolean>(true);
  const [toggleOnboardingEarlyCheckType, setToggleOnboardingEarlyCheckType] = useState<
    null | "enter" | "exit"
  >(null);

  const [isDesyncDrawerOpen, setIsDesyncDrawerOpen] = useState<boolean>(false);
  const [isAutoRepairOpen, setIsAutoRepairOpen] = useState<boolean>(false);
  const [isESCMandatoryDrawerOpen, setIsESCMandatoryDrawerOpen] = useState<boolean>(false);
  const [isLockedDeviceDrawerOpen, setLockedDeviceDrawerOpen] = useState<boolean>(false);

  // Used to know if a first genuine check already happened and to pass the information to the ESC
  const [isAlreadyGenuine, setIsAlreadyGenuine] = useState<boolean>(false);

  const [isPreviousUpdateCancelled, setIsPreviousUpdateCancelled] = useState<boolean>(false);

  // True when the device reported isOnboarded=true during polling. Used to bypass
  // the exit toggle after ESC (the device was never put into ESC mode via toggle).
  const [deviceDetectedOnboarded, setDeviceDetectedOnboarded] = useState<boolean>(false);

  // States handling a UI trick to hide the header while the desync alert overlay
  // is displayed from the companion
  const [isHeaderOverlayOpen, setIsHeaderOverlayOpen] = useState<boolean>(false);
  const [headerOverlayDelayMs, setHeaderOverlayDelayMs] = useState<number>(
    NORMAL_DESYNC_OVERLAY_DISPLAY_DELAY_MS,
  );

  const isFocused = useIsFocused();
  const isOsUpdatesEnabled = useFeature("ldmkOsUpdates")?.enabled ?? false;

  const productName = getDeviceModel(device.modelId).productName || device.modelId;

  // Depending on the current step, the close button triggers different paths
  const onCloseButtonPress = useCallback(() => {
    if (currentStep === "early-security-check") {
      setIsESCMandatoryDrawerOpen(true);
    } else if (!returnToPreviousScreen(navigation, backReturnsToPrevious)) {
      if (hasCompletedOnboarding) {
        navigation.popToTop();
      } else {
        rootNavigation.reset({
          index: 0,
          routes: [
            {
              name: NavigatorName.BaseOnboarding,
              state: {
                routes: [
                  {
                    name: NavigatorName.Onboarding,
                    state: {
                      routes: [
                        {
                          name: ScreenName.OnboardingWelcome,
                        },
                        {
                          name: ScreenName.OnboardingPostWelcomeSelection,
                        },
                        {
                          name: ScreenName.OnboardingDeviceSelection,
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        });
      }
    }
  }, [currentStep, rootNavigation, navigation, hasCompletedOnboarding, backReturnsToPrevious]);

  // Updates dynamically the screen header to handle a possible overlay
  useEffect(() => {
    navigation.setOptions({
      headerShown: true,
      header: () => (
        <>
          <SafeAreaView edges={["top", "left", "right"]}>
            <Flex my={5} pl={5} flexDirection="row" justifyContent="flex-start" alignItems="center">
              <NavigationHeaderBackButton onPress={onCloseButtonPress} />
            </Flex>
          </SafeAreaView>
          <PlainOverlay isOpen={isHeaderOverlayOpen} delay={headerOverlayDelayMs} />
        </>
      ),
    });
  }, [navigation, isHeaderOverlayOpen, headerOverlayDelayMs, onCloseButtonPress]);

  const {
    onboardingState,
    allowedError,
    fatalError,
    resetStates: resetPollingStates,
    lockedDevice,
  } = useOnboardingStatePolling({
    device,
    pollingPeriodMs: POLLING_PERIOD_MS,
    stopPolling: !isPollingOn || !isFocused,
  });

  const { state: toggleOnboardingEarlyCheckState } = useToggleOnboardingEarlyCheck({
    deviceId: device.deviceId,
    deviceName: device.deviceName ?? null,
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

  // Called when the device seems not to be in the correct state anymore.
  // Probably because the device restarted.
  // If the caller knows that the device is already genuine, save this information.
  const notifyEarlySecurityCheckShouldReset = useCallback(
    (
      {
        isAlreadyGenuine,
        isPreviousUpdateCancelled,
      }: { isAlreadyGenuine: boolean; isPreviousUpdateCancelled: boolean } = {
        isAlreadyGenuine: false,
        isPreviousUpdateCancelled: false,
      },
    ) => {
      setIsPreviousUpdateCancelled(isPreviousUpdateCancelled);
      setIsAlreadyGenuine(isAlreadyGenuine);
      setCurrentStep("loading");
      // Resets the polling state because it could return the same result object (and so no state has changed)
      // but we want to re-trigger the useEffect handling the polling result
      resetPollingStates();
      setIsPollingOn(true);
    },
    [resetPollingStates],
  );

  // Called when the user taps on the "cancel" button in the mandatory drawer
  const onCancelEarlySecurityCheck = useCallback(() => {
    setIsESCMandatoryDrawerOpen(false);
    if (returnToPreviousScreen(navigation, backReturnsToPrevious)) return;
    navigation.popToTop();
  }, [navigation, backReturnsToPrevious]);

  // Handles current step and toggling onboarding early check logics from polling information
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
      // Stops polling before the genuine check to prevent concurrent withDevice calls
      // (polling + genuine check) from corrupting the BLE transport.
      setIsPollingOn(false);
      // Resets the `useToggleOnboardingEarlyCheck` hook. Avoids having a case where for ex
      // check type == "exit" and toggle status still being == "success" from the previous toggle
      setToggleOnboardingEarlyCheckType(null);
      setCurrentStep("early-security-check");
    } else if (isOnboarded) {
      // Device reports itself as already onboarded, force the ESC so the genuine check always
      // runs. We skip the toggle APDU because the device is not in its onboarding state machine.
      setIsPollingOn(false);
      setToggleOnboardingEarlyCheckType(null);
      setDeviceDetectedOnboarded(true);
      setCurrentStep("early-security-check");
    } else {
      setIsPollingOn(false);
      setCurrentStep("companion");
    }
  }, [onboardingState]);

  // The repaired device has to be picked again: the bootloader error must not reopen the repair.
  const handleBackFromOsUpdate = useCallback(
    (_updateState: UpdateStep) => {
      resetPollingStates();
      leaveToDeviceSelection(navigation);
    },
    [navigation, resetPollingStates],
  );

  // A fatal error during polling triggers directly an error message (or the auto repair)
  useEffect(() => {
    if (isFocused && fatalError) {
      if (fatalError?.name === "UnexpectedBootloader") {
        log("SyncOnboardingIndex", "Device in bootloader mode. Trying to auto repair", {
          fatalError,
        });
        setIsPollingOn(false);
        if (isOsUpdatesEnabled) {
          navigation.navigate(ScreenName.SyncOnboardingOsUpdate, {
            device,
            mode: OsUpdateFlowMode.BOOTLOADER_REPAIR,
            onBackFromUpdate: handleBackFromOsUpdate,
          });
        } else {
          setIsAutoRepairOpen(true);
        }
      } else {
        log("SyncOnboardingIndex", "Fatal error during polling", { fatalError });
        setIsPollingOn(false);
        setIsDesyncDrawerOpen(true);
      }
    }
  }, [fatalError, isFocused, isOsUpdatesEnabled, navigation, device, handleBackFromOsUpdate]);

  // An allowed error during polling (which makes the polling retry) only triggers an error message after a timeout
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    if (isFocused && allowedError && allowedError?.name !== "LockedDeviceError") {
      log("SyncOnboardingIndex", "Polling allowed error", { allowedError });

      timeout = setTimeout(() => {
        setIsPollingOn(false);
        setIsDesyncDrawerOpen(true);
      }, DESYNC_TIMEOUT_MS);
    }

    return () => {
      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, [allowedError, isFocused]);

  useEffect(() => {
    if (lockedDevice) {
      setLockedDeviceDrawerOpen(true);
    }

    return () => {
      setLockedDeviceDrawerOpen(false);
    };
  }, [lockedDevice]);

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

  const onLostDevice = useCallback(() => {
    setIsDesyncDrawerOpen(true);
  }, []);

  const handleDesyncRetry = useCallback(() => {
    track("button_clicked", {
      button: "Try again",
      drawer: "Could not connect to Stax",
    });
    // handleDesyncClose is then called once the drawer is fully closed
    setIsDesyncDrawerOpen(false);
  }, []);

  const handleDesyncClose = useCallback(() => {
    setIsDesyncDrawerOpen(false);
    navigation.goBack();
  }, [navigation]);

  const handleAutoRepairClose = useCallback(() => {
    setIsAutoRepairOpen(false);
    setIsPollingOn(true);
  }, []);

  let stepContent = (
    <Flex height="100%" width="100%" justifyContent="center" alignItems="center">
      <InfiniteLoader />
    </Flex>
  );

  if (currentStep === "early-security-check") {
    stepContent = (
      <EarlySecurityCheck
        navigation={navigation}
        route={route}
        device={device}
        isAlreadyGenuine={isAlreadyGenuine}
        isPreviousUpdateCancelled={isPreviousUpdateCancelled}
        isDeviceOnboarded={deviceDetectedOnboarded}
        notifyOnboardingEarlyCheckEnded={notifyOnboardingEarlyCheckEnded}
        notifyEarlySecurityCheckShouldReset={notifyEarlySecurityCheckShouldReset}
        onCancelOnboarding={onCancelEarlySecurityCheck}
      />
    );
  } else if (currentStep === "companion") {
    stepContent = (
      <TwoStepSyncOnboardingCompanion
        navigation={navigation}
        device={device}
        notifyEarlySecurityCheckShouldReset={notifyEarlySecurityCheckShouldReset}
        onLostDevice={onLostDevice}
        onShouldHeaderBeOverlaid={setIsHeaderOverlayOpen}
        updateHeaderOverlayDelay={setHeaderOverlayDelayMs}
      />
    );
  }

  return (
    <>
      <DesyncDrawer
        isOpen={isDesyncDrawerOpen && isFocused}
        onClose={handleDesyncClose}
        onRetry={handleDesyncRetry}
        device={device}
      />
      <AutoRepairDrawer isOpen={isAutoRepairOpen} onDone={handleAutoRepairClose} device={device} />
      <EarlySecurityCheckMandatoryDrawer
        productName={productName}
        isOpen={isESCMandatoryDrawerOpen}
        onResume={() => {
          setIsESCMandatoryDrawerOpen(false);
        }}
        onCancel={onCancelEarlySecurityCheck}
      />
      <UnlockDeviceDrawer
        isOpen={isLockedDeviceDrawerOpen}
        onClose={() => {
          // Closing because the user pressed on close button (the device is still locked)
          if (lockedDevice) {
            // Triggers the same close button behavior than closing the entire sync onboarding
            onCloseButtonPress();
          }
        }}
        device={device}
      />
      {stepContent}
    </>
  );
};
