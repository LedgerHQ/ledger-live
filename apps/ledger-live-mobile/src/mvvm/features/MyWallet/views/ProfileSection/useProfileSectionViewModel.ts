import { track } from "@shared/analytics";
import { useCallback, useState } from "react";
import { useFeature } from "@features/platform-feature-flags";
import { useTranslation } from "~/context/Locale";
import { MY_WALLET_TRACKING_BUTTON, MY_WALLET_TRACKING_PAGE_NAME } from "../../constants";

export type ProfileSectionViewModel = Readonly<{
  isAvatarEnabled: boolean;
  isPickerOpen: boolean;
  editLabel: string;
  onOpenPicker: () => void;
  onClosePicker: () => void;
}>;

export function useProfileSectionViewModel(): ProfileSectionViewModel {
  const { t } = useTranslation();
  const isAvatarEnabled = useFeature("avatar")?.enabled === true;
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
