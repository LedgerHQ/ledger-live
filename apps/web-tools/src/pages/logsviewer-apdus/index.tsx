import React from "react";
import { ApdusTabView } from "./ApdusTabView";
import { DEFAULT_DECODE_DEPS } from "./defaults";
import { ExplainSelection } from "./explain";
import { useApdusTabViewModel, type ApdusTabProps } from "./useApdusTabViewModel";

export type { ApdusTabProps } from "./useApdusTabViewModel";

export function ApdusTab(props: ApdusTabProps) {
  const viewModel = useApdusTabViewModel(props, DEFAULT_DECODE_DEPS);
  return (
    <ApdusTabView
      {...viewModel}
      selectable
      selectionBar={
        <ExplainSelection
          groups={viewModel.selectedGroups}
          registry={viewModel.registry}
          deviceModelId={props.deviceModelId}
          canSelectAll={viewModel.canSelectAll}
          onSelectAll={viewModel.onSelectAll}
          onClearSelection={viewModel.onClearSelection}
        />
      }
    />
  );
}
