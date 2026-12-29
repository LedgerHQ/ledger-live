import React, { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Box } from "@ledgerhq/lumen-ui-rnative";

export function AddAccountSwipeHint() {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(1.2);
  const translateX = useSharedValue(0);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 400 }),
        withTiming(1, { duration: 1300 }),
        withTiming(0, { duration: 400 }),
      ),
      -1,
    );
    scale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 400 }),
        withTiming(0.8, { duration: 100 }),
        withTiming(0.8, { duration: 1600 }),
        withTiming(1.2, { duration: 0 }),
      ),
      -1,
    );
    translateX.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 500 }),
        withTiming(80, { duration: 1200, easing: Easing.in(Easing.cubic) }),
        withTiming(80, { duration: 400 }),
        withTiming(0, { duration: 0 }),
      ),
      -1,
    );
    return () => {
      cancelAnimation(opacity);
      cancelAnimation(scale);
      cancelAnimation(translateX);
    };
  }, [opacity, scale, translateX]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }, { scaleX: scale.value }, { scaleY: scale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      testID="add-account-swipe-hint"
      style={[styles.container, animatedStyle]}
    >
      <Box
        lx={{
          width: "s40",
          height: "s40",
          borderRadius: "full",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "accent",
        }}
        style={styles.outer}
      >
        <Box
          lx={{
            width: "s20",
            height: "s20",
            borderRadius: "full",
            backgroundColor: "accent",
          }}
        />
      </Box>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 4,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  outer: {
    opacity: 0.7,
  },
});
