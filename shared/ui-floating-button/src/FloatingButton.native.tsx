import React from "react";
import { Animated } from "react-native";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
import { FLOATING_BUTTON_Z_INDEX } from "./constants";
import type { FloatingButtonProps } from "./FloatingButton.types";
import { useDraggablePosition } from "./native/useDraggablePosition";

const DEFAULT_BUTTON_SIZE = 40;

export function FloatingButton({
  children,
  width = DEFAULT_BUTTON_SIZE,
  height = DEFAULT_BUTTON_SIZE,
  initialTopOffset,
  zIndex = FLOATING_BUTTON_Z_INDEX,
  testID,
}: FloatingButtonProps) {
  const styles = useStyleSheet(
    () => ({
      wrapper: {
        position: "absolute",
        top: 0,
        start: 0,
        zIndex,
      },
    }),
    [zIndex],
  );

  const { panHandlers, translateX, translateY } = useDraggablePosition({
    width,
    height,
    initialTopOffset: initialTopOffset ?? 2 * height,
  });

  return (
    <Animated.View
      testID={testID}
      style={[styles.wrapper, { transform: [{ translateX }, { translateY }] }]}
      {...panHandlers}
    >
      {children}
    </Animated.View>
  );
}
