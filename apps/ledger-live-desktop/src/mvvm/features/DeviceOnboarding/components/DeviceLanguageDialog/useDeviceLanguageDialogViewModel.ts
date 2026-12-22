import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { getDeviceModel } from "@ledgerhq/devices";
import { track } from "@shared/analytics";
import { useDeviceBlocked } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { CONNECTION_TYPES } from "~/renderer/analytics/hooks/variables";
import type {
  DeviceLanguageDialogProps,
  DeviceLanguageDialogStep,
  DeviceLanguageDialogViewProps,
} from "./types";

const ANALYTICS_CONTEXT = "Page SyncOnboarding";

export function useDeviceLanguageDialogViewModel({
  device,
  language,
  onInstallStarted,
  onClose,
}: DeviceLanguageDialogProps): DeviceLanguageDialogViewProps {
  const { t } = useTranslation();
  const isDeviceBlocked = useDeviceBlocked();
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
    setStep("installed");
  }, [language]);

  const onInstallError = useCallback(
    (error: Error) => {
      track(`${ANALYTICS_CONTEXT} LanguageInstallError`, { error });
      if (error.name !== "LanguageInstallRefusedOnDevice") return;
      track("User refused languageInstall on device", {
        deviceType: device.modelId,
        connectionType: device.wired ? CONNECTION_TYPES.USB : CONNECTION_TYPES.BLE,
        platform: "LLD",
        flow: "SyncOnboarding",
      });
    },
    [device],
  );

  return {
    device,
    step,
    language,
    canDismiss: !isDeviceBlocked,
    title: t("deviceLocalization.changeDeviceLanguagePrompt.title", textValues),
    description: t("deviceLocalization.changeDeviceLanguagePrompt.description", textValues),
    changeLabel: t("deviceLocalization.changeLanguage"),
    dontChangeLabel: t("deviceLocalization.dontChangeLanguage"),
    closeLabel: t("common.close"),
    onChange,
    onClose,
    onInstalled,
    onInstallError,
  };
}
