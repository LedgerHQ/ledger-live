import { FlatList, type ListRenderItem } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import type { FeatureId } from "@shared/feature-flags";
import type { FeatureFlagsToolProps } from "../../types";
import { FlagRow } from "../flagRow/FlagRow";
import { FlagListEmpty } from "../flagListEmpty/FlagListEmpty";
import { FlagEditorBottomSheet } from "../FlagEditorBottomSheet/FlagEditorBottomSheet";
import { ToolBar } from "../toolBar/ToolBar";
import { useFlagListViewModel, type FlagListViewProps } from "./useFlagListViewModel";

const keyExtractor = (id: FeatureId) => id;
const renderItem: ListRenderItem<FeatureId> = ({ item }) => <FlagRow id={item} />;
const listContentStyle = { paddingHorizontal: 12, paddingVertical: 8, gap: 6 } as const;

function FlagListView({ toolBarProps, sortedFlagIds, firebaseProject }: FlagListViewProps) {
  return (
    <>
      <Box lx={{ flex: 1, overflow: "hidden" }}>
        <ToolBar {...toolBarProps} firebaseProject={firebaseProject} />
        <FlatList
          style={{ flex: 1 }}
          contentContainerStyle={listContentStyle}
          windowSize={5}
          data={sortedFlagIds}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListEmptyComponent={FlagListEmpty}
        />
      </Box>
      <FlagEditorBottomSheet />
    </>
  );
}

export const FlagList = (props: FeatureFlagsToolProps) => (
  <FlagListView {...useFlagListViewModel(props)} />
);
