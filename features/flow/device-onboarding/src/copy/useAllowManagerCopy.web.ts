import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export type AllowManagerCopy = Readonly<{ title: string; description: string }>;

export function useAllowManagerCopy(productName: string): AllowManagerCopy {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      title: t("deviceOnboarding.continueOnDevice.title", { productName }),
      description: t("deviceOnboarding.continueOnDevice.description"),
    }),
    [t, productName],
  );
}
