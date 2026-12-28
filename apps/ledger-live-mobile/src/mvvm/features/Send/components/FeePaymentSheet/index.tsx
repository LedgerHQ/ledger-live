import React, { useCallback } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet, BottomSheetView, type useBottomSheetRef } from "@ledgerhq/lumen-ui-rnative";
import { useFeePaymentSheetViewModel } from "./useFeePaymentSheetViewModel";
import { FeePaymentSheetView } from "./FeePaymentSheetView";

type FeePaymentSheetProps = Readonly<{
  sheetRef: ReturnType<typeof useBottomSheetRef>;
  onClosed?: () => void;
}>;

export function FeePaymentSheet({ sheetRef, onClosed }: FeePaymentSheetProps) {
  const { bottom: bottomInset } = useSafeAreaInsets();
  const onDone = useCallback(() => sheetRef.current?.dismiss(), [sheetRef]);
  // The view model stays out here: only props cross into the sheet's portal.
  const { onClose, ...viewModel } = useFeePaymentSheetViewModel({ onDone });
  const handleClose = useCallback(() => {
    onClose();
    onClosed?.();
  }, [onClose, onClosed]);

  return (
    <BottomSheet
      ref={sheetRef}
      enableDynamicSizing
      snapPoints={null}
      onClose={handleClose}
      onDismiss={handleClose}
    >
      <BottomSheetView style={{ paddingBottom: bottomInset + 16 }}>
        <FeePaymentSheetView {...viewModel} />
      </BottomSheetView>
    </BottomSheet>
  );
}
