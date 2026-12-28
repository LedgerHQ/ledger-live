import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export type FirmwareUpdateAvailableCopy = Readonly<{
  title: string;
  version: string;
  description: string;
  updateCta: string;
}>;

export function useFirmwareUpdateAvailableCopy(
  productName: string,
  firmwareVersion: string,
): FirmwareUpdateAvailableCopy {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      title: t("earlySecurityCheck.firmwareUpdateAvailableDrawer.title", { productName }),
      version: t("earlySecurityCheck.firmwareUpdateAvailableDrawer.descriptionVersion", {
        firmwareVersion,
      }),
      description: t("earlySecurityCheck.firmwareUpdateAvailableDrawer.description", {
        productName,
      }),
      updateCta: t("earlySecurityCheck.firmwareUpdateAvailableDrawer.updateCta"),
    }),
    [t, productName, firmwareVersion],
  );
}
