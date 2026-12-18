import { useCallback } from "react";
import { useTranslation } from "@shared/i18n";

const LABELLED_ICON_IDS = [
  "user",
  "basketball",
  "beer",
  "billiard",
  "cherry",
  "chess",
  "dog",
  "duck",
  "frog",
  "hammer",
  "horseshoe",
  "icecream",
  "skull",
] as const;

const LABELLED_COLOR_IDS = ["black", "blue", "green", "purple", "white", "yellow"] as const;

type LabelledIconId = (typeof LABELLED_ICON_IDS)[number];
type LabelledColorId = (typeof LABELLED_COLOR_IDS)[number];

function isLabelledIconId(id: string): id is LabelledIconId {
  return (LABELLED_ICON_IDS as readonly string[]).includes(id);
}

function isLabelledColorId(id: string): id is LabelledColorId {
  return (LABELLED_COLOR_IDS as readonly string[]).includes(id);
}

export function useAvatarPickerCopy() {
  const { t } = useTranslation();

  const getIconLabel = useCallback(
    (id: string) => (isLabelledIconId(id) ? t(`avatar.picker.icon.${id}`) : id),
    [t],
  );
  const getColorLabel = useCallback(
    (id: string) => (isLabelledColorId(id) ? t(`avatar.picker.color.${id}`) : id),
    [t],
  );

  return {
    title: t("avatar.picker.title"),
    caption: t("avatar.picker.caption"),
    applyLabel: t("avatar.picker.apply"),
    previewAlt: t("avatar.picker.previewAlt"),
    iconsGroupLabel: t("avatar.picker.iconsLabel"),
    colorsGroupLabel: t("avatar.picker.colorsLabel"),
    loadingLabel: t("avatar.picker.loading"),
    errorLabel: t("avatar.picker.error"),
    retryLabel: t("avatar.picker.retry"),
    getIconLabel,
    getColorLabel,
  };
}
