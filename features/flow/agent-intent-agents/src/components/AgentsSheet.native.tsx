import React, { useCallback, useState, type ReactNode } from "react";
import { BottomSheetScrollView } from "@ledgerhq/lumen-ui-rnative";
import { QueuedBottomSheet, useBottomSheetBottomInset } from "@shared/ui-queued-bottom-sheet";
import { useAndroidBack } from "@features/platform-agent-intent/native";

const CONTENT_BOTTOM_SPACING = 24;

function SheetContent({ children }: Readonly<{ children: ReactNode }>) {
  const bottomInset = useBottomSheetBottomInset();
  return (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingBottom: bottomInset + CONTENT_BOTTOM_SPACING }}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </BottomSheetScrollView>
  );
}

export function AgentsSheet({
  isOpen,
  onClose,
  testID,
  children,
}: Readonly<{ isOpen: boolean; onClose: () => void; testID: string; children: ReactNode }>) {
  useAndroidBack(isOpen, onClose);
  // The sheet reports its close when the closing animation starts: keep the content until hidden.
  const [isContentShown, setIsContentShown] = useState(isOpen);
  if (isOpen && !isContentShown) setIsContentShown(true);
  const onModalHide = useCallback(() => {
    if (!isOpen) setIsContentShown(false);
  }, [isOpen]);
  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      onClose={onClose}
      onModalHide={onModalHide}
      enableDynamicSizing
      maxDynamicContentSize="fullWithOffset"
      contentHasBottomSpace
      testID={testID}
    >
      {isOpen || isContentShown ? <SheetContent>{children}</SheetContent> : null}
    </QueuedBottomSheet>
  );
}
