import React, { useCallback, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  KeyboardAvoidingViewProps,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Config from "react-native-config";
import { HeaderHeightContext } from "@react-navigation/elements";
import {
  HEIGHT as ExperimentalHeaderHeight,
  useIsExperimentalHeaderVisible,
} from "LLM/features/Settings/components/ExperimentalHeader";

export const KEYBOARD_VIEW_WINDOW_PROBE = "keyboard-view-window-probe";

type Props = {
  style?: KeyboardAvoidingViewProps["style"];
  children: React.ReactNode;
  behavior?: KeyboardAvoidingViewProps["behavior"];
  /** Bottom space the view already pads itself, such as a safe-area inset, that the keyboard may cover. */
  bottomInset?: number;
};

const KeyboardView = React.memo<Props>(
  ({
    style = {
      flex: 1,
    },
    children,
    behavior,
    bottomInset = 0,
  }: Props) => {
    const isExperimental = useIsExperimentalHeaderVisible();
    const headerHeight = React.useContext(HeaderHeightContext) ?? 0;
    const experimentalHeaderHeight = isExperimental || Config.DETOX ? ExperimentalHeaderHeight : 0;
    const estimatedParentTop = headerHeight + experimentalHeaderHeight;
    const [measuredParentTop, setMeasuredParentTop] = useState<number | null>(null);
    const windowProbeRef = useRef<View>(null);

    const measureParentTop = useCallback((event: LayoutChangeEvent) => {
      const topInParent = event.nativeEvent.layout.y;
      windowProbeRef.current?.measureInWindow((_x, topInWindow) => {
        setMeasuredParentTop(topInWindow - topInParent);
      });
    }, []);

    return (
      <KeyboardAvoidingView
        style={[style]}
        keyboardVerticalOffset={(measuredParentTop ?? estimatedParentTop) - bottomInset}
        behavior={behavior ?? "height"}
        onLayout={measureParentTop}
        enabled
      >
        <View
          ref={windowProbeRef}
          style={styles.windowProbe}
          pointerEvents="none"
          testID={KEYBOARD_VIEW_WINDOW_PROBE}
        />
        {children}
      </KeyboardAvoidingView>
    );
  },
);

const styles = StyleSheet.create({
  windowProbe: { position: "absolute", top: 0, left: 0, width: 0, height: 0 },
});

export default KeyboardView;
