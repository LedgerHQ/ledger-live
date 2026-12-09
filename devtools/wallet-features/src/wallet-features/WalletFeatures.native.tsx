import { ScrollView } from "react-native";
import type { WalletFeaturesToolProps } from "../types";
import { ActionsSection } from "../components/ActionsSection/ActionsSection";
import { FlagSection } from "../components/FlagSection/FlagSection";
import { JsonSection } from "../components/JsonSection/JsonSection";
import { ParamsSection } from "../components/ParamsSection/ParamsSection";
import { useWalletFeaturesScreenViewModel } from "./useWalletFeaturesScreenViewModel";

export default function WalletFeatures(props: WalletFeaturesToolProps) {
  const { flag, setParam, setAll, actions } = props;
  const {
    rows,
    canEnableAll,
    canDisableAll,
    isJsonShown,
    toggleJson,
    json,
    scrollEscapesHostPadding,
    contentStyle,
  } = useWalletFeaturesScreenViewModel(props);

  return (
    <ScrollView
      alwaysBounceVertical={false}
      style={scrollEscapesHostPadding}
      contentContainerStyle={contentStyle}
    >
      <FlagSection flag={flag} />
      <ParamsSection rows={rows} onChange={setParam} />
      <ActionsSection
        canEnableAll={canEnableAll}
        canDisableAll={canDisableAll}
        onSetAll={setAll}
        actions={actions}
      />
      <JsonSection json={json} isShown={isJsonShown} onToggle={toggleJson} />
    </ScrollView>
  );
}
