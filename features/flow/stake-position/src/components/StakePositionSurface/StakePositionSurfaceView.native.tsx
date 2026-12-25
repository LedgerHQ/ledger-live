import React, { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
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

/** The gap kept above a full height sheet, below the status bar. */
const FULL_HEIGHT_TOP_OFFSET = 45;

function SheetBody({
  title,
  isFullHeight,
  children,
}: Readonly<{ title?: string; isFullHeight: boolean; children: ReactNode }>) {
  const bottomInset = useBottomSheetBottomInset();

  return (
    <BottomSheetScrollView
      alwaysBounceVertical={false}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingBottom: bottomInset + 16,
        ...(isFullHeight ? { flexGrow: 1 } : {}),
      }}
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
  isFullHeight,
  onDismiss,
  onHidden,
  isDismissible,
  children,
  testID,
}: StakePositionSurfaceViewProps) {
  const { height: windowHeight } = useWindowDimensions();
  const { top: topInset } = useSafeAreaInsets();
  const fullHeightSnapPoints = [windowHeight - topInset - FULL_HEIGHT_TOP_OFFSET];

  const [isSheetVisibleToUser, setIsSheetVisibleToUser] = useState(false);
  const areSheetsLocked = useAreBottomSheetsLocked();
  const dismissOnAndroidBack = isDismissible && !areSheetsLocked ? onDismiss : undefined;

  // The sheet reports every close, also the one this surface asks for by no longer being open (the
  // device step takes over, the request is closed): that one is not the user's, nor the queue's.
  // The sheet reports it from the cleanup of its own passive effect: the ref is up to date by then
  // only if it is written in a layout effect, which runs before every passive cleanup.
  const isOpenRef = useRef(isOpen);
  useLayoutEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);
  const dismissWhileRequested = useCallback(() => {
    if (isOpenRef.current) onDismiss();
  }, [onDismiss]);

  useAndroidBack(isOpen && isSheetVisibleToUser, dismissOnAndroidBack);

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      noCloseButton={!isDismissible}
      preventBackdropClick={!isDismissible}
      onClose={isDismissible ? dismissWhileRequested : undefined}
      onOpened={() => setIsSheetVisibleToUser(true)}
      onModalHide={() => {
        setIsSheetVisibleToUser(false);
        onHidden?.();
      }}
      enablePanDownToClose={false}
      restoreOnFocus
      enableDynamicSizing={!isFullHeight}
      snapPoints={isFullHeight ? fullHeightSnapPoints : undefined}
      maxDynamicContentSize={Platform.OS === "ios" ? "fullWithOffset" : windowHeight - topInset}
      contentHasBottomSpace
      testID={testID}
    >
      <SheetBody title={isTitleInHeader ? title : undefined} isFullHeight={isFullHeight}>
        {children}
      </SheetBody>
    </QueuedBottomSheet>
  );
}
