import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";

export function useAvatarPickerCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      title: t("avatar.picker.title"),
      caption: t("avatar.picker.caption"),
      applyLabel: t("avatar.picker.apply"),
      previewAlt: t("avatar.picker.previewAlt"),
      iconsGroupLabel: t("avatar.picker.iconsLabel"),
      colorsGroupLabel: t("avatar.picker.colorsLabel"),
      loadingLabel: t("avatar.picker.loading"),
      errorLabel: t("avatar.picker.error"),
      retryLabel: t("avatar.picker.retry"),
    }),
    [t],
  );
}
