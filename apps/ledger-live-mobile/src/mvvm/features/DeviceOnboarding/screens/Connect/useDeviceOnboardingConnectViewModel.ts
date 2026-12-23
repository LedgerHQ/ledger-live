import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIsFocused, useNavigation, type ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { isSyncOnboardingSupported } from "@ledgerhq/live-common/device/use-cases/isSyncOnboardingSupported";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-mobile";
import { dmkToLedgerDeviceIdMap, type DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { NavigatorName, ScreenName } from "~/const";
import { knownDevicesSelector } from "~/reducers/knownDevices";
import { readOnlyModeEnabledSelector } from "~/reducers/settings";
import type { LanguagePromptProps } from "~/screens/SyncOnboarding/LanguagePrompt";
import {
  useDeviceOnboardingHost,
  useDeviceOnboardingSession,
} from "../../hooks/DeviceOnboardingProvider";
import { useOfferSync } from "../../hooks/useOfferSync";
import type { DeviceUnlockSheetProps } from "../../types";
import {
  deviceLockedState,
  readingState,
  shouldRevealFunnel,
  toDeviceUnlockSheetProps,
} from "@features/flow-device-onboarding";
import { selectPairedKnownDevices } from "../../utils/pairedDevice";

export type DeviceOnboardingConnectModel = Readonly<{
  closeLabel: string;
  showDeviceList: boolean;
  unlockSheet: DeviceUnlockSheetProps | null;
  continueOnDevice: DeviceUnlockSheetProps | null;
  languagePrompt: LanguagePromptProps | null;
  onConnected: (result: DeviceConnectionResult) => void;
  onClose: () => void;
  onDeviceNotFound: () => void;
}>;

export function useDeviceOnboardingConnectViewModel(): DeviceOnboardingConnectModel {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const isFocused = useIsFocused();
  const { t } = useTranslation();
  const dmk = useDeviceManagementKit();
  const offerSync = useOfferSync();
  const knownDevices = useSelector(knownDevicesSelector);
  const readOnlyModeEnabled = useSelector(readOnlyModeEnabledSelector);
  const [wasReadOnlyAtEntry] = useState(readOnlyModeEnabled);
  const [pairedDevice, setPairedDevice] = useState<Device>();
  const [languageDone, setLanguageDone] = useState(false);
  const revealed = useRef(false);
  const lockedAtStartup = useRef(false);

  const pairedKnownDevices = useMemo(
    () => selectPairedKnownDevices(knownDevices, pairedDevice?.deviceId),
    [knownDevices, pairedDevice?.deviceId],
  );
  const host = useMemo(
    () => ({
      navigation,
      dmk,
      knownDevices: pairedKnownDevices,
      offerSync,
      wasReadOnlyAtEntry,
    }),
    [dmk, navigation, offerSync, pairedKnownDevices, wasReadOnlyAtEntry],
  );
  useDeviceOnboardingHost(host);
  const { adopt, discard, state, error, context } = useDeviceOnboardingSession();

  // At `awaitingStart` the machine waits for the user, so the prompt does not race its exchanges.
  const offerLanguage =
    pairedDevice !== undefined &&
    isSyncOnboardingSupported(pairedDevice.modelId) &&
    error === null &&
    state === "awaitingStart" &&
    context?.onboardedOnEntry === false;
  const onLanguageDone = useCallback(() => setLanguageDone(true), []);

  useEffect(() => {
    if (state === deviceLockedState) {
      lockedAtStartup.current = true;
    } else if (state !== readingState && state !== "awaitingSession") {
      lockedAtStartup.current = false;
    }
  }, [state]);

  // Keep the pairing screen until the machine knows which screen comes next.
  useEffect(() => {
    if (!pairedDevice || revealed.current) return;
    if (!shouldRevealFunnel(state, error)) return;
    if (offerLanguage && !languageDone) return;
    revealed.current = true;
    const wasLockedAtStartup =
      state === "awaitingSession" && error === null && lockedAtStartup.current;
    navigation.replace(ScreenName.DeviceOnboardingFunnel, {
      pairedDeviceId: pairedDevice.deviceId,
      wasReadOnlyAtEntry,
      ...(wasLockedAtStartup ? { lockedAtStartup: true as const } : {}),
    });
  }, [error, languageDone, navigation, offerLanguage, pairedDevice, state, wasReadOnlyAtEntry]);

  const onConnected = useCallback(
    (result: DeviceConnectionResult) => {
      setPairedDevice({
        deviceId: result.compatDeviceId,
        deviceName: result.compatDeviceName,
        modelId: dmkToLedgerDeviceIdMap[result.connectedDevice.modelId],
        wired: result.compatDeviceWired,
      });
      adopt(result);
    },
    [adopt],
  );

  const onClose = useCallback(() => {
    if (pairedDevice && !revealed.current) discard();
    navigation.goBack();
  }, [discard, navigation, pairedDevice]);

  // Push on top of the flow: back returns here. A `pop` showed Get Started first.
  const onDeviceNotFound = useCallback(() => {
    navigation.push(NavigatorName.BaseOnboarding, {
      screen: NavigatorName.Onboarding,
      params: { screen: ScreenName.OnboardingDeviceSelection, params: { missingDevice: true } },
    });
  }, [navigation]);

  const sheetDevice =
    pairedDevice && error === null ? toDeviceUnlockSheetProps(pairedDevice) : null;

  return {
    closeLabel: t("common.close"),
    showDeviceList: isFocused || pairedDevice !== undefined,
    unlockSheet: state === deviceLockedState ? sheetDevice : null,
    continueOnDevice: state === "deviceBusy" ? sheetDevice : null,
    languagePrompt: offerLanguage ? { device: pairedDevice, onDone: onLanguageDone } : null,
    onConnected,
    onClose,
    onDeviceNotFound,
  };
}
