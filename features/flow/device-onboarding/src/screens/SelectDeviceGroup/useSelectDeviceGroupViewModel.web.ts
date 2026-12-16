import { useState } from "react";
import { useTranslation } from "@shared/i18n";
import atomImage from "./images/atom.webp";
import nanoImage from "./images/nano.webp";
import touchscreenImage from "./images/touchscreen.webp";
import type {
  DeviceGroup,
  SelectDeviceGroupScreenProps,
  SelectDeviceGroupViewProps,
} from "./types";

const GROUPS = {
  atom: { labelKey: "deviceOnboarding.selectDevice.atom", image: atomImage },
  touchscreen: { labelKey: "deviceOnboarding.selectDevice.touchscreen", image: touchscreenImage },
  nano: { labelKey: "deviceOnboarding.selectDevice.nano", image: nanoImage },
} as const satisfies Record<DeviceGroup, { labelKey: string; image: string }>;

export function useSelectDeviceGroupViewModel({
  groups,
  onContinue,
  onBack,
  onClose,
}: SelectDeviceGroupScreenProps): SelectDeviceGroupViewProps {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<DeviceGroup | null>(null);
  const selectedGroup = picked && groups.includes(picked) ? picked : null;

  return {
    title: t("deviceOnboarding.selectDevice.title"),
    continueLabel: t("common.continue"),
    backLabel: t("common.back"),
    closeLabel: t("common.close"),
    groups: groups.map(group => ({
      group,
      label: t(GROUPS[group].labelKey),
      image: GROUPS[group].image,
    })),
    selectedGroup,
    onSelectGroup: setPicked,
    onContinue: () => {
      if (selectedGroup) onContinue(selectedGroup);
    },
    onBack,
    onClose,
  };
}
