import { FlatList, type ListRenderItem } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { CryptoAssetsListToolProps } from "../types";
import { OptionsSection } from "../components/OptionsSection/OptionsSection";
import { TokenItem } from "../components/TokenItem/TokenItem";
import { TokensFooter } from "../components/TokensSection/TokensFooter";
import { TokensHeader } from "../components/TokensSection/TokensHeader";
import { type TokenRow, useCryptoAssetsListViewModel } from "./useCryptoAssetsListViewModel";

const keyOf = (row: TokenRow) => row.id;

const renderRow: ListRenderItem<TokenRow> = ({ item }) => (
  <Box lx={{ paddingHorizontal: "s16" }}>
    <TokenItem row={item} />
  </Box>
);

export default function CryptoAssetsList(props: CryptoAssetsListToolProps) {
  const { options, list } = useCryptoAssetsListViewModel(props);
  const { bottom } = useSafeAreaInsets();

  return (
    <FlatList
      data={list.rows}
      keyExtractor={keyOf}
      renderItem={renderRow}
      ListHeaderComponent={
        <>
          <OptionsSection
            options={options}
            isReadDisabled={list.isLoading}
            onRead={list.read}
            readLabel={list.readLabel}
          />
          <TokensHeader list={list} />
        </>
      }
      ListFooterComponent={<TokensFooter list={list} />}
      keyboardShouldPersistTaps="handled"
      alwaysBounceVertical={false}
      // The host pads every tool by the bottom inset: run the scroll to the screen edge instead.
      style={{ marginBottom: -bottom }}
      contentContainerStyle={{ paddingBottom: bottom }}
    />
  );
}
