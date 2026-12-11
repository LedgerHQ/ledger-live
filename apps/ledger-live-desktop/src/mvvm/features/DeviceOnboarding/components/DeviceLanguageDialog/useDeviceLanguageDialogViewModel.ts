import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { getDeviceModel } from "@ledgerhq/devices";
import { track } from "@shared/analytics";
import { DEFAULT_LANGUAGE, Languages } from "~/config/languages";
import type {
  DeviceLanguageDialogProps,
  DeviceLanguageDialogStep,
  DeviceLanguageDialogViewProps,
} from "./types";

export function useDeviceLanguageDialogViewModel({
  deviceModelInfo,
  currentLanguage,
  analyticsContext,
  analyticsPayload,
  onClose,
}: DeviceLanguageDialogProps): DeviceLanguageDialogViewProps {
  const { t } = useTranslation();
  const [step, setStep] = useState<DeviceLanguageDialogStep>("offer");
  const [hasInstallFailed, setHasInstallFailed] = useState(false);

  const deviceLanguage =
    Languages[currentLanguage].deviceSupport?.label ?? DEFAULT_LANGUAGE.deviceSupport.label;
  const textValues = {
    deviceName: getDeviceModel(deviceModelInfo.modelId).productName,
    language: t(`deviceLocalization.languages.${deviceLanguage}`),
  };

  const onChange = useCallback(() => {
    track(`${analyticsContext} LanguageInstallTriggered`, { selectedLanguage: deviceLanguage });
    setStep("installing");
  }, [analyticsContext, deviceLanguage]);

  const onInstalled = useCallback(() => {
    track(`${analyticsContext} LanguageInstalled`, { selectedLanguage: deviceLanguage });
    setStep("installed");
  }, [analyticsContext, deviceLanguage]);

  const onInstallError = useCallback(
    (error: Error) => {
      setHasInstallFailed(true);
      track(`${analyticsContext} LanguageInstallError`, { error });
      track("User refused languageInstall on device", {
        ...analyticsPayload,
        platform: "LLD",
        flow: "SyncOnboarding",
      });
    },
    [analyticsContext, analyticsPayload],
  );

  return {
    step,
    deviceLanguage,
    canDismiss: step !== "installing" || hasInstallFailed,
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
