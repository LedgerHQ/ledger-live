import { useCallback, useState } from "react";
import { useTranslation } from "~/context/Locale";
import { track } from "@shared/analytics";
import { useFeature } from "@features/platform-feature-flags";
import { MY_WALLET_TRACKING_BUTTON, MY_WALLET_TRACKING_PAGE_NAME } from "../../constants";

export function useProfileSectionViewModel() {
  const { t } = useTranslation();
  const isAvatarEnabled = useFeature("avatar")?.enabled ?? false;
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const onOpenPicker = useCallback(() => {
    track("button_clicked", {
      button: MY_WALLET_TRACKING_BUTTON.avatar,
      page: MY_WALLET_TRACKING_PAGE_NAME,
    });
    setIsPickerOpen(true);
  }, []);

  const onClosePicker = useCallback(() => setIsPickerOpen(false), []);

  return {
    isAvatarEnabled,
    isPickerOpen,
    editLabel: t("avatar.editLabel"),
    onOpenPicker,
    onClosePicker,
  };
}

export type ProfileSectionViewProps = ReturnType<typeof useProfileSectionViewModel>;
