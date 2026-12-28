import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";
import { SkeletonTileProps } from "../../types";

const SKELETON_TILE_WIDTH = 96;
const ANIMATION_DURATION = 800;
const STAGGER_DELAY = 100;

const SkeletonTile = ({ index }: SkeletonTileProps) => {
  const { theme } = useTheme();
  const skeletonColor = theme.colors.bg.mutedStrong;

  const opacity = useSharedValue(0.4);

  useEffect(() => {
    const delay = index * STAGGER_DELAY;
    opacity.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, {
          duration: ANIMATION_DURATION,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true,
      ),
    );
  }, [opacity, index]);

  const animatedStyle = useAnimatedStyle(
    () => ({
      opacity: opacity.value,
    }),
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.bg.mutedTransparent }]}
      testID={`market-banner-skeleton-${index}`}
    >
      <Animated.View style={[styles.icon, { backgroundColor: skeletonColor }, animatedStyle]} />
      <View style={styles.textGroup}>
        <Animated.View
          style={[styles.nameBar, { backgroundColor: skeletonColor }, animatedStyle]}
        />
        <Animated.View
          style={[styles.changeBar, { backgroundColor: skeletonColor }, animatedStyle]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: SKELETON_TILE_WIDTH,
    flexGrow: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 16,
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
    rowGap: 12,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 24,
  },
  textGroup: {
    width: "100%",
    alignItems: "center",
    rowGap: 8,
  },
  nameBar: {
    width: 60,
    height: 12,
    borderRadius: 6,
  },
  changeBar: {
    width: 48,
    height: 12,
    borderRadius: 6,
  },
});

export default React.memo(SkeletonTile);
