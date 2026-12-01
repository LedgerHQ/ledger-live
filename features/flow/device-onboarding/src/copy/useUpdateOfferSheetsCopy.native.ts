import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { OfferedUpdate } from "../screens/Setup/components/UpdateOfferSheets/types";

export function useUpdateOfferSheetsCopy(update: OfferedUpdate | null) {
  const { t } = useTranslation();
  const current = update?.current ?? "";
  const available = update?.available ?? "";

  return useMemo(
    () => ({
      offer: {
        title: t("deviceOnboarding.setup.updateOffer.title"),
        description: [
          t("deviceOnboarding.setup.updateOffer.versions", { current, available }),
          t("deviceOnboarding.setup.updateOffer.description"),
        ].join("\n\n"),
        updateLabel: t("deviceOnboarding.setup.updateOffer.updateCta"),
      },
      skip: {
        title: t("deviceOnboarding.setup.updateOffer.skip.title"),
        description: t("deviceOnboarding.setup.updateOffer.skip.description"),
        updateLabel: t("deviceOnboarding.setup.updateOffer.skip.updateCta"),
        skipLabel: t("deviceOnboarding.setup.updateOffer.skip.skipCta"),
      },
    }),
    [t, current, available],
  );
}
