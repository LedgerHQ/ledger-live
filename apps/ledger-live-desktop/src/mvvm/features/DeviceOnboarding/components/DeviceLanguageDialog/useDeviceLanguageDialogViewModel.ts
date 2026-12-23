import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { createIntent } from "@features/platform-device-intent";
import { getDeviceModel } from "@ledgerhq/devices";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { track } from "@shared/analytics";
import type { InitializationInput } from "LLD/components/DeviceIntentExecutor";
import { CONNECTION_TYPES } from "~/renderer/analytics/hooks/variables";
import {
  installLanguageIntentPlatformDefinition,
  type InstallLanguageJobState,
} from "./installLanguageIntent";
import type {
  DeviceLanguageDialogProps,
  DeviceLanguageDialogStep,
  DeviceLanguageDialogViewProps,
} from "./types";

const ANALYTICS_CONTEXT = "Page SyncOnboarding";

const DEVICE_INITIALIZATION_INPUT: InitializationInput = {
  appName: "BOLOS",
  dependencies: [],
  requireLatestFirmware: false,
  allowNonOnboardedDevice: true,
};

export function useDeviceLanguageDialogViewModel({
  device,
  language,
  onInstallStarted,
  onClose,
}: DeviceLanguageDialogProps): DeviceLanguageDialogViewProps {
  const { t } = useTranslation();
  const [step, setStep] = useState<DeviceLanguageDialogStep>("offer");

  const textValues = {
    deviceName: getDeviceModel(device.modelId).productName,
    language: t(`deviceLocalization.languages.${language}`),
  };

  const onChange = useCallback(() => {
    track(`${ANALYTICS_CONTEXT} LanguageInstallTriggered`, { selectedLanguage: language });
    setStep("installing");
    onInstallStarted();
  }, [language, onInstallStarted]);

  const onInstalled = useCallback(() => {
    track(`${ANALYTICS_CONTEXT} LanguageInstalled`, { selectedLanguage: language });
  }, [language]);

  const onInstallError = useCallback(
    (error: unknown) => {
      track(`${ANALYTICS_CONTEXT} LanguageInstallError`, { error });
      if (!(error instanceof Error) || error.name !== "LanguageInstallRefusedOnDevice") return;
      track("User refused languageInstall on device", {
        deviceType: device.modelId,
        connectionType: device.wired ? CONNECTION_TYPES.USB : CONNECTION_TYPES.BLE,
        platform: "LLD",
        flow: "SyncOnboarding",
      });
    },
    [device],
  );

  const onJobStateChanged = useCallback(
    (jobState: InstallLanguageJobState) => {
      if (jobState.type === "error") onInstallError(jobState.error);
    },
    [onInstallError],
  );

  const createInstallIntent = useCallback(
    () =>
      createIntent(
        installLanguageIntentPlatformDefinition,
        { language },
        { onResult: onInstalled, onJobStateChanged, onJobError: onInstallError },
      ),
    [language, onInstallError, onInstalled, onJobStateChanged],
  );

  const [intent, setIntent] = useState(createInstallIntent);
  const onRetry = useCallback(() => setIntent(createInstallIntent()), [createInstallIntent]);

  const dmkModelId =
    device.modelId in ledgerToDmkDeviceIdMap
      ? ledgerToDmkDeviceIdMap[device.modelId as keyof typeof ledgerToDmkDeviceIdMap]
      : undefined;

  const deviceConnectionParams = useMemo(
    () => ({ acceptedDeviceModelIds: dmkModelId ? [dmkModelId] : [] }),
    [dmkModelId],
  );

  const closeLabel = t("common.close");
  const extraProps = useMemo(
    () => ({ language, closeLabel, onRetry }),
    [language, closeLabel, onRetry],
  );

  return {
    step,
    title: t("deviceLocalization.changeDeviceLanguagePrompt.title", textValues),
    description: t("deviceLocalization.changeDeviceLanguagePrompt.description", textValues),
    changeLabel: t("deviceLocalization.changeLanguage"),
    dontChangeLabel: t("deviceLocalization.dontChangeLanguage"),
    onChange,
    onClose,
    executor: {
      deviceConnectionParams,
      deviceInitializationInput: DEVICE_INITIALIZATION_INPUT,
      intent,
      extraProps,
    },
  };
}
