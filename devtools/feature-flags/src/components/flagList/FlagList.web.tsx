import type { FeatureFlagsToolProps } from "../../types";
import { FlagRow } from "../flagRow/FlagRow";
import { FlagListSummary } from "../flagListSummary/FlagListSummary";
import { FlagListEmpty } from "../flagListEmpty/FlagListEmpty";
import { Divider } from "@ledgerhq/lumen-ui-react";
import { FlagDetailsDialog } from "../flagDetailsDialog/FlagDetailsDialog";
import { ToolBar } from "../toolBar/ToolBar";
import { FirebaseProjectTag } from "../firebaseProjectTag/FirebaseProjectTag";
import { useFlagListViewModel, type FlagListViewProps } from "./useFlagListViewModel";

function FlagListView({
  toolBarProps,
  summaryProps,
  firebaseProject,
  sortedFlagIds,
  getFlagDisplayState,
  setOverride,
  clearOverride,
  onSelectFlag,
  selectedFlagId,
  onCloseDetails,
  clearSelectedOverride,
}: FlagListViewProps) {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="shrink-0 bg-canvas">
        <FirebaseProjectTag project={firebaseProject} />
        <ToolBar {...toolBarProps} />
        <Divider />
        <FlagListSummary {...summaryProps} />
        <Divider className="bg-canvas-muted" />
      </div>
      {selectedFlagId && (
        <FlagDetailsDialog
          setOverride={setOverride}
          display={getFlagDisplayState(selectedFlagId)}
          onClose={onCloseDetails}
          clearOverride={clearSelectedOverride}
        />
      )}
      <div className="scrollbar-custom min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
        {sortedFlagIds.length === 0 ? (
          <FlagListEmpty />
        ) : (
          <div className="flex flex-col gap-6 py-8">
            {sortedFlagIds.map(featureId => (
              <FlagRow
                key={featureId}
                display={getFlagDisplayState(featureId)}
                setOverride={setOverride}
                clearOverride={clearOverride}
                onSelect={() => onSelectFlag(featureId)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export const FlagList = (props: FeatureFlagsToolProps) => (
  <FlagListView {...useFlagListViewModel(props)} />
);
