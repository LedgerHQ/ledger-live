import {
  type DeviceIntentExecutorProps,
  type ExecutorPlatformConfiguration,
} from "@features/platform-device-intent";
import { useDeviceIntentExecutorUi } from "@features/platform-device-intent/react";
import type { DeviceFlowFailure } from "@ledgerhq/live-dmk-shared";
import { DeviceIntentExecutorHeaderContext } from "@ledgerhq/live-dmk-shared/react";
import { BottomSheetHeader, BottomSheetScrollView } from "@ledgerhq/lumen-ui-rnative";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import React, { useCallback, useRef } from "react";
import { Platform, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DeviceDisconnected } from "./components/DeviceDisconnected";
import { IntentError } from "./components/IntentError";
import { InvalidOperation } from "./components/InvalidOperation";
import Connection from "./Connection";
import ContextInitializer, { InitializerConfig } from "./ContextInitializer";
import {
  DeviceIntentTrackingProvider,
  type DeviceIntentTrackingProperties,
  type SourceFlow,
} from "./utils/DeviceIntentTrackingContext";
import type { InitializationInput } from "./types";
import { useDeviceIntentExecutorViewModel } from "./useDeviceIntentExecutorViewModel";

export { buildDeviceInitializationInput } from "./ContextInitializer/utils/buildDeviceInitializationInput";
export type { InitializationInput } from "./types";
export { ContinueOnDevice } from "./components/DeviceGenericStates/ContinueOnDevice";
export type { SourceFlow } from "./utils/DeviceIntentTrackingContext";

type Props<JobState, Input, ExtraProps, Result = undefined> = Omit<
  DeviceIntentExecutorProps<JobState, Input, ExtraProps, InitializationInput, Result>,
  "onUserCancel"
> & {
  /** Gets the error screen the user closed, if any. */
  onUserCancel: (failure: DeviceFlowFailure | null) => void;
  initializerConfig?: InitializerConfig;
  /**
   * Originating user intent that initiated the device flow. Required for analytics.
   */
  sourceFlow: SourceFlow;
  /**
   * Generic analytics bag merged into the deviceUxV2 funnel events emitted by this
   * flow.
   */
  analyticsProperties?: DeviceIntentTrackingProperties;
  /**
   * Sheet open request when it must differ from `enabled`. A caller that stays mounted
   * while the sheet closes sets this to false and unmounts from `onDeviceSheetDismissed`.
   */
  isRequestingToBeOpened?: boolean;
  /** Fires once the sheet has settled open, which is when the user sees it. */
  onDeviceSheetOpened?: () => void;
  /** Fires once the sheet has left the screen, including when it never opened. */
  onDeviceSheetDismissed?: () => void;
  /** Hides the sheet while the intent runs, until the executor needs the user again. */
  hidden?: boolean;
};

const platformConfig: ExecutorPlatformConfiguration<InitializationInput, InitializerConfig> = {
  DeviceConnectionComponent: Connection,
  DeviceContextInitializerComponent: ContextInitializer,
  DeviceDisconnectedComponent: DeviceDisconnected,
  IntentErrorComponent: IntentError,
  InvalidOperationComponent: InvalidOperation,
};

/**
 * LWM wrapper around `@features/platform-device-intent`'s `DeviceIntentExecutor`.
 */
export function DeviceIntentExecutor<JobState, Input, ExtraProps, Result = undefined>(
  props: Props<JobState, Input, ExtraProps, Result>,
): React.ReactElement {
  const { height: windowHeight } = useWindowDimensions();
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();
  // Lumen's static preset can force Android dynamic sheets full height, so use the live window cap.
  const maxDynamicContentSize = Platform.OS === "ios" ? "fullWithOffset" : windowHeight - topInset;
  const {
    isRequestingToBeOpened,
    onDeviceSheetOpened,
    onDeviceSheetDismissed,
    hidden = false,
    ...executorProps
  } = props;
  const {
    wrappedProps,
    hasHeaderOverride,
    headerContextValue,
    trackingContextValue,
    onHeaderClosePressed,
    onBackdropPress,
  } = useDeviceIntentExecutorViewModel(executorProps);
  const { element, phase } = useDeviceIntentExecutorUi({
    ...wrappedProps,
    platformConfig,
    initializerConfig: wrappedProps.initializerConfig,
  });
  const sheetHidden = hidden && (phase === "intentExecution" || phase === "idle");
  const sheetHiddenRef = useRef(sheetHidden);
  sheetHiddenRef.current = sheetHidden;
  const { onUserCancel } = wrappedProps;
  const handleClose = useCallback(() => {
    if (!sheetHiddenRef.current) onUserCancel();
  }, [onUserCancel]);

  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={(isRequestingToBeOpened ?? wrappedProps.enabled) && !sheetHidden}
      onClose={handleClose}
      onOpened={onDeviceSheetOpened}
      onModalHide={onDeviceSheetDismissed}
      onHeaderClosePressed={onHeaderClosePressed}
      onBackdropPress={onBackdropPress}
      hideHandle
      enableDynamicSizing
      maxDynamicContentSize={maxDynamicContentSize}
    >
      <DeviceIntentTrackingProvider value={trackingContextValue}>
        <DeviceIntentExecutorHeaderContext.Provider value={headerContextValue}>
          <BottomSheetScrollView
            contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
            stickyHeaderIndices={[0]}
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            {hasHeaderOverride ? <View /> : <BottomSheetHeader density="expanded" />}
            {element}
          </BottomSheetScrollView>
        </DeviceIntentExecutorHeaderContext.Provider>
      </DeviceIntentTrackingProvider>
    </QueuedBottomSheet>
  );
}
