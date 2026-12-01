import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export function useReconnectSheetCopy(productName: string) {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      reconnecting: {
        title: t("deviceOnboarding.setup.connection.reconnecting.title", { productName }),
        description: t("deviceOnboarding.setup.connection.reconnecting.description", {
          productName,
        }),
      },
      failed: {
        title: t("deviceOnboarding.setup.connection.failed.title", { productName }),
        description: t("deviceOnboarding.setup.connection.failed.description", { productName }),
      },
      retryLabel: t("deviceOnboarding.setup.connection.failed.retryCta"),
      helpLabel: t("deviceOnboarding.setup.connection.failed.helpCta"),
    }),
    [t, productName],
  );
}
