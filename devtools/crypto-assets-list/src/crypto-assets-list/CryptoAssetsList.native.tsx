import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { CryptoAssetsListToolProps } from "../types";
import { OptionsSection } from "../components/OptionsSection/OptionsSection";
import { TokensSection } from "../components/TokensSection/TokensSection";
import { useCryptoAssetsListViewModel } from "./useCryptoAssetsListViewModel";

export default function CryptoAssetsList(props: CryptoAssetsListToolProps) {
  const { options, list } = useCryptoAssetsListViewModel(props);
  const { bottom } = useSafeAreaInsets();

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      alwaysBounceVertical={false}
      // The host pads every tool by the bottom inset: run the scroll to the screen edge instead.
      style={{ marginBottom: -bottom }}
      contentContainerStyle={{ paddingBottom: bottom }}
    >
      <OptionsSection
        options={options}
        isRefreshDisabled={list.isLoading}
        onRefresh={list.refresh}
      />
      <TokensSection list={list} />
    </ScrollView>
  );
}
