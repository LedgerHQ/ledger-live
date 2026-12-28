import React, { useCallback } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BottomSheet,
  BottomSheetScrollView,
  type useBottomSheetRef,
} from "@ledgerhq/lumen-ui-rnative";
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
  const { onDismiss, ...viewModel } = useFeePaymentSheetViewModel({ onDone });
  // Not onClose: a resource's tooltip only minimizes the sheet, which must keep the staged pick.
  const handleDismiss = useCallback(() => {
    onDismiss();
    onClosed?.();
  }, [onDismiss, onClosed]);

  return (
    <BottomSheet ref={sheetRef} enableDynamicSizing snapPoints={null} onDismiss={handleDismiss}>
      <BottomSheetScrollView contentContainerStyle={{ paddingBottom: bottomInset + 16 }}>
        <FeePaymentSheetView {...viewModel} />
      </BottomSheetScrollView>
    </BottomSheet>
  );
}
