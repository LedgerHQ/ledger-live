import React, { useState, type ReactNode } from "react";
import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheetHeader, BottomSheetScrollView } from "@ledgerhq/lumen-ui-rnative";
import {
  QueuedBottomSheet,
  useAreBottomSheetsLocked,
  useBottomSheetBottomInset,
} from "@shared/ui-queued-bottom-sheet";
import type { StakePositionSurfaceViewProps } from "./StakePositionSurfaceView.types";
import { useAndroidBack } from "./useAndroidBack";

function SheetBody({ title, children }: Readonly<{ title?: string; children: ReactNode }>) {
  const bottomInset = useBottomSheetBottomInset();

  return (
    <BottomSheetScrollView
      alwaysBounceVertical={false}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
    >
      <BottomSheetHeader density={title ? "expanded" : "compact"} title={title} />
      {children}
    </BottomSheetScrollView>
  );
}

export function StakePositionSurfaceView({
  isOpen,
  title,
  isTitleInHeader,
  onDismiss,
  onHidden,
  isDismissible,
  children,
  testID,
}: StakePositionSurfaceViewProps) {
  const { height: windowHeight } = useWindowDimensions();
  const { top: topInset } = useSafeAreaInsets();

  const [isSheetVisibleToUser, setIsSheetVisibleToUser] = useState(false);
  const areSheetsLocked = useAreBottomSheetsLocked();
  const dismissOnAndroidBack = isDismissible && !areSheetsLocked ? onDismiss : undefined;

  useAndroidBack(isOpen && isSheetVisibleToUser, dismissOnAndroidBack);

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      noCloseButton={!isDismissible}
      preventBackdropClick={!isDismissible}
      onClose={isDismissible ? onDismiss : undefined}
      onOpened={() => setIsSheetVisibleToUser(true)}
      onModalHide={() => {
        setIsSheetVisibleToUser(false);
        onHidden?.();
      }}
      enablePanDownToClose={false}
      restoreOnFocus
      enableDynamicSizing
      maxDynamicContentSize={Platform.OS === "ios" ? "fullWithOffset" : windowHeight - topInset}
      contentHasBottomSpace
      testID={testID}
    >
      <SheetBody title={isTitleInHeader ? title : undefined}>{children}</SheetBody>
    </QueuedBottomSheet>
  );
}
