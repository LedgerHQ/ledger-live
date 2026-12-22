import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { getDeviceModel } from "@ledgerhq/devices";
import { track } from "@shared/analytics";
import { useDeviceBlocked } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { DEFAULT_LANGUAGE, Languages } from "~/config/languages";
import type {
  DeviceLanguageDialogProps,
  DeviceLanguageDialogStep,
  DeviceLanguageDialogViewProps,
} from "./types";

export function useDeviceLanguageDialogViewModel({
  device,
  deviceModelInfo,
  currentLanguage,
  analyticsContext,
  analyticsPayload,
  onClose,
}: DeviceLanguageDialogProps): DeviceLanguageDialogViewProps {
  const { t } = useTranslation();
  const isDeviceBlocked = useDeviceBlocked();
  const [step, setStep] = useState<DeviceLanguageDialogStep>("offer");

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
    device,
    step,
    deviceLanguage,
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
