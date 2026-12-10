import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { MachineInputKey } from "../screens/DeviceOnboardingQaTool/DeviceOnboardingQaTool.types";

export function useDeviceOnboardingQaToolLabels() {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      title: t("settings.debug.deviceOnboardingQa.title"),
      back: t("settings.debug.back"),
      connect: t("settings.debug.deviceOnboardingQa.connect"),
      preview: t("settings.debug.deviceOnboardingQa.preview"),
      machineInput: (key: MachineInputKey) =>
        t(`settings.debug.deviceOnboardingQa.machineInputs.${key}`),
      applyExits: {
        label: t("settings.debug.deviceOnboardingQa.applyExits.label"),
        hint: t("settings.debug.deviceOnboardingQa.applyExits.hint"),
      },
      exit: {
        title: t("settings.debug.deviceOnboardingQa.exit.title"),
        none: t("settings.debug.deviceOnboardingQa.exit.none"),
        reason: t("settings.debug.deviceOnboardingQa.exit.reason"),
        model: t("settings.debug.deviceOnboardingQa.exit.model"),
        session: t("settings.debug.deviceOnboardingQa.exit.session"),
      },
    }),
    [t],
  );
}
