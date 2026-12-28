import React, { useCallback } from "react";
import { FlashList, FlashListProps } from "@shopify/flash-list";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { Pressable } from "react-native";
import { Asset } from "~/types/asset";
import BigNumber from "bignumber.js";
import globalSyncRefreshControl from "~/components/globalSyncRefreshControl";
import { withDiscreetMode } from "~/context/DiscreetModeContext";
import isEqual from "lodash/isEqual";
import useAssetsListViewModel, { type Props } from "../../hooks/useAssetsListViewModel";
import AssetItem from "../AssetItem";

type ViewProps = ReturnType<typeof useAssetsListViewModel>;

const SyncFlashList = globalSyncRefreshControl<FlashListProps<Asset>>(FlashList);

const View: React.FC<ViewProps> = ({
  assetsToDisplay,
  onItemPress,
  onContentChange,
  isSyncEnabled,
}) => {
  const List = isSyncEnabled ? SyncFlashList : FlashList;

  const renderItem = useCallback(
    ({ item }: { item: Asset }) => {
      return (
        <Pressable
          style={({ pressed }: { pressed: boolean }) => [
            { opacity: pressed ? 0.5 : 1.0, marginVertical: 12 },
          ]}
          hitSlop={6}
          onPress={onItemPress.bind(null, item)}
        >
          <Box lx={{ height: "s40", flexDirection: "row", columnGap: "s12" }}>
            <AssetItem asset={item} balance={BigNumber(item.amount)} />
          </Box>
        </Pressable>
      );
    },
    [onItemPress],
  );

  return (
    <List
      testID="AssetsList"
      renderItem={renderItem}
      data={assetsToDisplay}
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={onContentChange}
    />
  );
};

const AssetsListView: React.FC<Props> = props => {
  const viewModel = useAssetsListViewModel(props);
  return <View {...viewModel} />;
};

export default React.memo(withDiscreetMode(AssetsListView), isEqual);
