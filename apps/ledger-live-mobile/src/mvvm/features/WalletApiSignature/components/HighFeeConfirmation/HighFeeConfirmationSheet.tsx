import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheetHeader, BottomSheetView } from "@ledgerhq/lumen-ui-rnative";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { useTranslation } from "~/context/Locale";
import { HighFeeConfirmationView } from "./HighFeeConfirmationView";

export type HighFeeConfirmationSheetProps = Readonly<{
  isOpen: boolean;
  onConfirm: () => void;
  onReject: () => void;
  onHidden: () => void;
}>;

export function HighFeeConfirmationSheet({
  isOpen,
  onConfirm,
  onReject,
  onHidden,
}: HighFeeConfirmationSheetProps) {
  const { t } = useTranslation();
  const { bottom: bottomInset } = useSafeAreaInsets();

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      onClose={onReject}
      onModalHide={onHidden}
      enableDynamicSizing
      testID="wallet-api-high-fee-sheet"
    >
      <BottomSheetView style={{ paddingBottom: bottomInset + 16 }}>
        <BottomSheetHeader density="compact" title={t("send.fees.title")} />
        <HighFeeConfirmationView
          message={t("walletApiSignTransaction.fees.highFee.message")}
          confirmLabel={t("walletApiSignTransaction.fees.highFee.confirm")}
          cancelLabel={t("common.cancel")}
          onConfirm={onConfirm}
          onCancel={onReject}
        />
      </BottomSheetView>
    </QueuedBottomSheet>
  );
}
