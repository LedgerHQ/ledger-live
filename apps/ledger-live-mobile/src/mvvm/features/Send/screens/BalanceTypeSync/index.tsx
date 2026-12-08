import React from "react";
import { BottomSheetHeader, BottomSheetView } from "@ledgerhq/lumen-ui-rnative";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { useBalanceTypeSyncSheetViewModel } from "./hooks/useBalanceTypeSyncSheetViewModel";

export type BalanceTypeSyncSheetProps = Readonly<{
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}>;

export function BalanceTypeSyncSheet({ isOpen, onClose, onComplete }: BalanceTypeSyncSheetProps) {
  const viewModel = useBalanceTypeSyncSheetViewModel();
  const { bottom: bottomInset } = useSafeAreaInsets();

  if (!viewModel.ready) {
    return null;
  }

  const { SyncComponent, account, transaction } = viewModel;

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      onClose={onClose}
      enableDynamicSizing
      testID="balance-type-sync-sheet"
    >
      <BottomSheetView style={{ paddingBottom: bottomInset + 24 }}>
        <BottomSheetHeader density="compact" />
        {isOpen ? (
          <SyncComponent
            key={account.id}
            account={account}
            transaction={transaction}
            onComplete={onComplete}
            onClose={onClose}
          />
        ) : null}
      </BottomSheetView>
    </QueuedBottomSheet>
  );
}
