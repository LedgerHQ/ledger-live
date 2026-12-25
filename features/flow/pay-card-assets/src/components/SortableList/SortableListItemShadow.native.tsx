import React, { type ReactNode } from "react";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useItemContext } from "react-native-sortables";

export type SortableListItemShadowProps = Readonly<{
  opacity: number;
  radius: number;
  elevation: number;
  children: ReactNode;
}>;

export function SortableListItemShadow({
  opacity,
  radius,
  elevation,
  children,
}: SortableListItemShadowProps) {
  const { activationAnimationProgress } = useItemContext();

  const shadowStyle = useAnimatedStyle(
    () => ({
      elevation: activationAnimationProgress.value > 0 ? elevation : 0,
      shadowColor: "black",
      shadowRadius: radius,
      shadowOpacity: activationAnimationProgress.value * opacity,
    }),
    [activationAnimationProgress, elevation, radius, opacity],
  );

  return <Animated.View style={shadowStyle}>{children}</Animated.View>;
}
