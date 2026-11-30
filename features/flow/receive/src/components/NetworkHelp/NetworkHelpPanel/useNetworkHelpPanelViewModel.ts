import { useTranslation } from "@shared/i18n";
import type { NetworkHelpPanelProps } from "./NetworkHelpPanel.types";
import type { NetworkHelpPanelViewProps } from "./NetworkHelpPanelView.types";

export function useNetworkHelpPanelViewModel({
  currencyName,
}: NetworkHelpPanelProps): NetworkHelpPanelViewProps {
  const { t } = useTranslation();

  return {
    choose: t("receiveAddress.networkHelp.choose", { currencyName }),
    testAmount: t("receiveAddress.networkHelp.testAmount"),
  };
}
