import React, { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Box, BottomSheetHeader, BottomSheetView, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { QueuedBottomSheet, useBottomSheetFooterInset } from "@shared/ui-queued-bottom-sheet";
import {
  FeeSelectionCustomFees,
  type FeeSelectionCustomFeesConfirm,
} from "../FeeSelectionCustomFees";
import { FeeSelectionStepView } from "./FeeSelectionStepView";
import { useFeeSelectionStepViewModel } from "./useFeeSelectionStepViewModel";
import type { FeeSelectionStepProps } from "./types";

type Props = FeeSelectionStepProps &
  Readonly<{
    isCustomFeesOpen: boolean;
    onOpenCustomFees: () => void;
    onCloseCustomFees: () => void;
  }>;

type FeeSelectionViewModel = ReturnType<typeof useFeeSelectionStepViewModel>;

export function FeeSelectionSheet({
  isOpen,
  onReject,
  onHidden,
  isCustomFeesOpen,
  onOpenCustomFees,
  onCloseCustomFees,
  ...params
}: Props) {
  const viewModel = useFeeSelectionStepViewModel({ ...params, onOpenCustomFees });
  const [customFeesConfirm, setCustomFeesConfirm] = useState<FeeSelectionCustomFeesConfirm | null>(
    null,
  );
  const footerConfirm = isCustomFeesOpen ? customFeesConfirm : null;
  const keepsInputsAboveKeyboard = isCustomFeesOpen;

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      onClose={onReject}
      onModalHide={onHidden}
      hasBackButton={isCustomFeesOpen}
      onBack={onCloseCustomFees}
      enableDynamicSizing={!keepsInputsAboveKeyboard}
      snapPoints="fullWithOffset"
      footer={
        footerConfirm ? (
          <Button
            appearance="base"
            size="lg"
            onPress={footerConfirm.onPress}
            disabled={footerConfirm.isDisabled}
            testID="wallet-api-custom-fees-confirm"
          >
            {footerConfirm.label}
          </Button>
        ) : null
      }
      testID="wallet-api-fee-sheet"
    >
      <FeeSelectionSheetContent
        viewModel={viewModel}
        isCustomFeesOpen={isCustomFeesOpen}
        onCloseCustomFees={onCloseCustomFees}
        onCustomFeesConfirmChange={setCustomFeesConfirm}
      />
    </QueuedBottomSheet>
  );
}

type FeeSelectionSheetContentProps = Readonly<{
  viewModel: FeeSelectionViewModel;
  isCustomFeesOpen: boolean;
  onCloseCustomFees: () => void;
  onCustomFeesConfirmChange: (confirm: FeeSelectionCustomFeesConfirm | null) => void;
}>;

function FeeSelectionSheetContent({
  viewModel,
  isCustomFeesOpen,
  onCloseCustomFees,
  onCustomFeesConfirmChange,
}: FeeSelectionSheetContentProps) {
  const { bottom: bottomInset } = useSafeAreaInsets();
  const footerInset = useBottomSheetFooterInset();
  const paddingBottom = footerInset > 0 ? footerInset : bottomInset + 16;

  return (
    <BottomSheetView style={{ paddingBottom }}>
      <BottomSheetHeader
        density="compact"
        title={isCustomFeesOpen ? viewModel.customFeesTitle : viewModel.title}
      />
      {isCustomFeesOpen ? (
        <FeeSelectionCustomFees
          {...viewModel.customFees}
          onConfirm={onCloseCustomFees}
          onConfirmChange={onCustomFeesConfirmChange}
        />
      ) : viewModel.highFeeConfirmation ? (
        <Box lx={{ gap: "s24" }} testID="wallet-api-high-fee-confirmation">
          <Text typography="body2" lx={{ color: "base" }}>
            {viewModel.highFeeConfirmation.message}
          </Text>
          <Box lx={{ gap: "s12" }}>
            <Button
              appearance="base"
              size="lg"
              onPress={viewModel.highFeeConfirmation.onConfirm}
              testID="wallet-api-high-fee-confirm"
            >
              {viewModel.highFeeConfirmation.confirmLabel}
            </Button>
            <Button
              appearance="gray"
              size="lg"
              onPress={viewModel.highFeeConfirmation.onCancel}
              testID="wallet-api-high-fee-cancel"
            >
              {viewModel.highFeeConfirmation.cancelLabel}
            </Button>
          </Box>
        </Box>
      ) : (
        <Box lx={{ gap: "s24" }}>
          <FeeSelectionStepView
            amountLabel={viewModel.amountLabel}
            amount={viewModel.amount}
            totalLabel={viewModel.totalLabel}
            total={viewModel.total}
            feeOptions={viewModel.feeOptions}
            error={viewModel.error}
          />
          <Button
            appearance="base"
            size="lg"
            onPress={viewModel.onContinue}
            disabled={!viewModel.canContinue}
            testID="wallet-api-fee-step-continue"
          >
            {viewModel.continueLabel}
          </Button>
        </Box>
      )}
    </BottomSheetView>
  );
}
