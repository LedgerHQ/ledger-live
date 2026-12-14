import { useState } from "react";
import { useTranslation } from "@shared/i18n";
import type { SettingsRowProps } from "@features/flow-settings";
import type {
  CustomLockScreenModel,
  CustomLockScreenToolProps,
} from "./CustomLockScreenTool.types";

const devices = [
  { value: "stax", label: "Ledger Stax" },
  { value: "europa", label: "Ledger Flex" },
  { value: "apex", label: "Ledger Nano Gen5" },
] as const satisfies readonly { value: CustomLockScreenModel; label: string }[];

export function useCustomLockScreenToolViewModel({
  launch,
  renderAssets,
}: CustomLockScreenToolProps) {
  const { t } = useTranslation();
  const [model, setModel] = useState<CustomLockScreenModel>("stax");
  const picker: SettingsRowProps = {
    title: t("settings.debug.customLockScreen.device"),
    trailing: {
      type: "select",
      options: devices,
      value: model,
      onSelectOption: value => {
        const device = devices.find(option => option.value === value);
        if (device) setModel(device.value);
      },
    },
  };
  const tester: SettingsRowProps = {
    title: t("settings.debug.customLockScreen.tester"),
    trailing: {
      type: "button",
      label: t("settings.debug.customLockScreen.launch"),
      onSelect: () => launch(model),
    },
  };
  return {
    picker,
    tester,
    assetsTitle: t("settings.debug.customLockScreen.assets"),
    assets: renderAssets(model),
  };
}
