import React, { useState } from "react";
import { Animated, PanResponder, StyleSheet, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "@shared/i18n";
import { IconButton } from "@ledgerhq/lumen-ui-rnative";
import { Chart5 } from "@ledgerhq/lumen-ui-rnative/symbols";

const BUTTON_SIZE = 40;
const FLOATING_Z_INDEX = 999;

type FloatingToggleButtonProps = Readonly<{
  onPress: () => void;
}>;

export function FloatingToggleButton({ onPress }: FloatingToggleButtonProps) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const { top, left, right, bottom } = useSafeAreaInsets();
  const [pan] = useState(() => new Animated.ValueXY({ x: width, y: top + 2 * BUTTON_SIZE }));
  const [panResponder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gestureState) =>
        Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5,
      onPanResponderGrant(_evt, gestureState) {
        pan.setOffset({
          x: gestureState.x0 - BUTTON_SIZE / 2,
          y: gestureState.y0 - BUTTON_SIZE / 2,
        });
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease() {
        pan.flattenOffset();
      },
    }),
  );

  const maxX = Math.max(left, width - right - BUTTON_SIZE);
  const maxY = Math.max(top, height - bottom - BUTTON_SIZE);

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          transform: [
            {
              translateX: pan.x.interpolate({
                inputRange: [left, maxX],
                outputRange: [left, maxX],
                extrapolate: "clamp",
              }),
            },
            {
              translateY: pan.y.interpolate({
                inputRange: [top, maxY],
                outputRange: [top, maxY],
                extrapolate: "clamp",
              }),
            },
          ],
        },
      ]}
      {...panResponder.panHandlers}
    >
      <IconButton
        appearance="base"
        size="sm"
        icon={Chart5}
        accessibilityLabel={t("settings.debug.analyticsConsole.actions.toggleVisibility")}
        onPress={onPress}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    zIndex: FLOATING_Z_INDEX,
    position: "absolute",
    top: 0,
    start: 0,
  },
});
