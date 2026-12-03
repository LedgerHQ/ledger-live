import React, { useEffect } from "react";
import {
  useFeeSelectionCustomFeesViewModel,
  type FeeSelectionCustomFeesConfirm,
  type FeeSelectionCustomFeesProps,
} from "./useFeeSelectionCustomFeesViewModel";
import { FeeSelectionCustomFeesView } from "./FeeSelectionCustomFeesView";

export type { FeeSelectionCustomFeesConfirm } from "./useFeeSelectionCustomFeesViewModel";

type Props = FeeSelectionCustomFeesProps &
  Readonly<{
    onConfirmChange: (confirm: FeeSelectionCustomFeesConfirm | null) => void;
  }>;

export function FeeSelectionCustomFees({ onConfirmChange, ...props }: Props) {
  const viewModel = useFeeSelectionCustomFeesViewModel(props);
  const { confirmLabel, isConfirmDisabled, onConfirm } = viewModel;

  useEffect(() => {
    onConfirmChange({ label: confirmLabel, isDisabled: isConfirmDisabled, onPress: onConfirm });
  }, [confirmLabel, isConfirmDisabled, onConfirm, onConfirmChange]);

  useEffect(() => () => onConfirmChange(null), [onConfirmChange]);

  return (
    <FeeSelectionCustomFeesView
      inputs={viewModel.inputs}
      fiatLabel={viewModel.fiatLabel}
      fiatValue={viewModel.fiatValue}
      onInputChange={viewModel.onInputChange}
      onInputClear={viewModel.onInputClear}
      hasCustomAssets={viewModel.hasCustomAssets}
      assetOptions={viewModel.assetOptions}
      selectedAssetId={viewModel.selectedAssetId}
      onAssetChange={viewModel.onAssetChange}
      suggestedLabel={viewModel.suggestedLabel}
      payFeesInLabel={viewModel.payFeesInLabel}
    />
  );
}
