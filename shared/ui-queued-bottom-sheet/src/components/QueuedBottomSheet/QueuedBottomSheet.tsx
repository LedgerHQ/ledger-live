import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Platform, View } from "react-native";
import {
  BottomSheetFooter,
  useBottomSheet,
  type BottomSheetFooterProps,
} from "@gorhom/bottom-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IsInBottomSheetProvider } from "../../contexts/IsInBottomSheetContext";
import { BottomSheetBackgroundContext } from "../../contexts/BottomSheetBackgroundContext";
import { BottomSheetBottomInsetContext } from "../../contexts/BottomSheetBottomInsetContext";
import { BottomSheetFooterInsetContext } from "../../contexts/BottomSheetFooterInsetContext";
import { useQueuedBottomSheet } from "../../internals/useQueuedBottomSheet";
import { BottomSheetInstanceContext } from "../../internals/BottomSheetInstanceContext";
import { GorhomForwardingBottomSheet } from "../../internals/lumenGorhomPassthrough";
import { QueuedBottomSheetFooter } from "../../internals/QueuedBottomSheetFooter";
import { useKeyboardHeight } from "../../internals/useKeyboardHeight";
import {
  createFooterContentStore,
  type FooterContentStore,
} from "../../internals/footerContentStore";
import type { QueuedBottomSheetProps } from "./types";

// Default "switch" only minimizes the outgoing sheet. Lumen forwards this to gorhom.
const replaceStackBehavior = { stackBehavior: "replace" } as const;

/**
 * Matches the manifest. On this setting gorhom stops offsetting the keyboard itself on Android,
 * which is what we want: its offset never lands there, so `QueuedBottomSheetFooter` and the content
 * inset of dynamic sheets step over the keyboard on their own and must not be lifted twice. iOS
 * ignores this prop.
 */
const androidKeyboardInputMode = "adjustResize";

/** `adjustResize` no longer shrinks the window for the keyboard from Android 15. */
const ANDROID_EDGE_TO_EDGE_API_LEVEL = 35;

export function QueuedBottomSheet({
  isRequestingToBeOpened = false,
  isForcingToBeOpened = false,
  onClose,
  onHeaderClosePressed,
  onBackdropPress,
  onBack,
  hasBackButton,
  onOpened,
  onModalHide,
  noCloseButton,
  preventBackdropClick,
  hideHandle,
  restoreOnFocus,
  children,
  snapPoints = ["70%", "90%"],
  enableDynamicSizing = false,
  enablePanDownToClose,
  enableBlurKeyboardOnGesture,
  enableHandlePanningGesture,
  enableContentPanningGesture,
  maxDynamicContentSize,
  contentHasBottomSpace = false,
  footer,
  testID,
}: QueuedBottomSheetProps) {
  const {
    sheetId,
    bottomSheetRef,
    areBottomSheetsLocked,
    handleBackdropPress,
    handleHeaderClosePressed,
    handleDismiss,
    handleOpened,
    handleAnimate,
    onBack: hookOnBack,
    enablePanDownToClose: computedEnablePanDownToClose,
    backgroundContextValue,
    backgroundComponent,
    isAwaitingNextPresentation,
  } = useQueuedBottomSheet({
    isRequestingToBeOpened,
    isForcingToBeOpened,
    onClose,
    onBack,
    onHeaderClosePressed,
    onBackdropPress,
    onModalHide,
    preventBackdropClick,
    restoreOnFocus,
  });

  // While a re-made request waits for the next presentation, the outgoing sheet keeps rendering
  // what it last committed instead of the new `children`/`footer`. Recorded on commit, so an
  // abandoned render cannot leak in.
  const committedContentRef = useRef({ children, footer });
  useLayoutEffect(() => {
    if (!isAwaitingNextPresentation) {
      committedContentRef.current = { children, footer };
    }
  }, [isAwaitingNextPresentation, children, footer]);
  const { children: content, footer: footerContent } = isAwaitingNextPresentation
    ? committedContentRef.current
    : { children, footer };

  const [footerHeight, setFooterHeight] = useState(0);
  const hasFooter = footerContent !== null && footerContent !== undefined;
  const contentBottomInset = useContentBottomInset(hasFooter, enableDynamicSizing);
  const showBottomSpace = !hasFooter && !(enableDynamicSizing && contentHasBottomSpace);

  const footerStoreRef = useRef<FooterContentStore | null>(null);
  if (footerStoreRef.current === null) {
    footerStoreRef.current = createFooterContentStore();
  }
  const footerStore = footerStoreRef.current;

  useEffect(() => {
    footerStore.setContent(footerContent ?? null);
  }, [footerContent, footerStore]);

  // gorhom memoizes the footer container on this identity, so a new function every render would
  // remount the footer and throw away its measured height.
  const renderFooter = useMemo(
    () =>
      function QueuedBottomSheetFooterSlot(footerProps: BottomSheetFooterProps) {
        return <FooterSlot {...footerProps} store={footerStore} onHeightChange={setFooterHeight} />;
      },
    [footerStore],
  );

  const handleOpen = useCallback(() => {
    if (handleOpened()) return;
    onOpened?.();
  }, [handleOpened, onOpened]);

  return (
    <GorhomForwardingBottomSheet
      {...replaceStackBehavior}
      ref={bottomSheetRef}
      testID={testID}
      accessible={false}
      footerComponent={hasFooter ? renderFooter : undefined}
      android_keyboardInputMode={androidKeyboardInputMode}
      snapPoints={enableDynamicSizing ? null : snapPoints}
      enableDynamicSizing={enableDynamicSizing}
      enablePanDownToClose={enablePanDownToClose ?? computedEnablePanDownToClose}
      enableBlurKeyboardOnGesture={enableBlurKeyboardOnGesture}
      enableHandlePanningGesture={enableHandlePanningGesture}
      enableContentPanningGesture={enableContentPanningGesture}
      maxDynamicContentSize={maxDynamicContentSize}
      hideCloseButton={noCloseButton || areBottomSheetsLocked}
      hideHandle={hideHandle}
      onBack={hasBackButton ? hookOnBack : undefined}
      onHeaderClosePressed={handleHeaderClosePressed}
      onAnimate={handleAnimate}
      onOpen={handleOpen}
      onDismiss={handleDismiss}
      backdropPressBehavior={preventBackdropClick || areBottomSheetsLocked ? "none" : "close"}
      onBackdropPress={handleBackdropPress}
      backgroundComponent={backgroundComponent}
    >
      <CloseWhenNoLongerRequested requested={isRequestingToBeOpened || isForcingToBeOpened} />
      <BottomSheetInstanceContext.Provider value={sheetId}>
        <BottomSheetBackgroundContext.Provider value={backgroundContextValue}>
          <BottomSheetFooterInsetContext.Provider value={hasFooter ? footerHeight : 0}>
            <BottomSheetBottomInsetContext.Provider value={contentBottomInset}>
              <IsInBottomSheetProvider>{content}</IsInBottomSheetProvider>
            </BottomSheetBottomInsetContext.Provider>
          </BottomSheetFooterInsetContext.Provider>
        </BottomSheetBackgroundContext.Provider>
      </BottomSheetInstanceContext.Provider>
      {showBottomSpace ? <OnscreenNavigationSafeArea /> : null}
    </GorhomForwardingBottomSheet>
  );
}

type FooterSlotProps = BottomSheetFooterProps &
  Readonly<{
    store: FooterContentStore;
    onHeightChange: (height: number) => void;
  }>;

function FooterSlot({
  store,
  onHeightChange,
  animatedFooterPosition,
  ...footerProps
}: FooterSlotProps): React.JSX.Element | null {
  const content = useSyncExternalStore(store.subscribe, store.getContent, store.getContent);
  if (content === null || content === undefined) return null;

  return (
    <BottomSheetFooter animatedFooterPosition={animatedFooterPosition} {...footerProps}>
      <QueuedBottomSheetFooter onHeightChange={onHeightChange}>{content}</QueuedBottomSheetFooter>
    </BottomSheetFooter>
  );
}

const CLOSE_RETRY_MS = 200;

function CloseWhenNoLongerRequested({ requested }: { requested: boolean }) {
  const { close } = useBottomSheet();
  const closeRef = useRef(close);
  closeRef.current = close;
  const wasRequestedRef = useRef(false);

  useEffect(() => {
    if (requested) {
      wasRequestedRef.current = true;
      return;
    }
    if (!wasRequestedRef.current) return;

    const closeSheet = () => {
      closeRef.current();
    };
    closeSheet();
    const retry = setInterval(closeSheet, CLOSE_RETRY_MS);
    return () => clearInterval(retry);
  }, [requested]);

  return null;
}

function OnscreenNavigationSafeArea() {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{ height: Platform.OS === "android" ? insets.bottom : 0 }}
      testID="queued-bottom-sheet-bottom-space"
    />
  );
}

/**
 * A footer pads over the safe area itself, and `OnscreenNavigationSafeArea` covers it on Android —
 * but only on a fixed-snap-point sheet, since dynamic sizing measures the content view alone and
 * that spacer is its sibling. Whatever is left is the content's to reserve.
 */
function useContentBottomInset(hasFooter: boolean, enableDynamicSizing: boolean): number {
  const insets = useSafeAreaInsets();
  const spacerCoversInset = Platform.OS === "android" && !enableDynamicSizing;
  const isContentLeftUnderKeyboard =
    enableDynamicSizing && !hasFooter && isWindowLeftUnderKeyboard();
  const keyboardHeight = useKeyboardHeight(isContentLeftUnderKeyboard);
  if (hasFooter || spacerCoversInset) return 0;

  const keyboardCoversSafeArea = Platform.OS === "ios";
  const keyboardRoom = keyboardCoversSafeArea ? keyboardHeight : insets.bottom + keyboardHeight;
  return Math.max(insets.bottom, keyboardRoom);
}

function isWindowLeftUnderKeyboard(): boolean {
  if (Platform.OS === "ios") return true;
  return Platform.OS === "android" && Platform.Version >= ANDROID_EDGE_TO_EDGE_API_LEVEL;
}
