import type { Animated, GestureResponderHandlers } from "react-native";

export type DraggablePositionOptions = Readonly<{
  width: number;
  height: number;
  initialTopOffset: number;
}>;

export type DraggablePosition = Readonly<{
  panHandlers: GestureResponderHandlers;
  translateX: Animated.AnimatedInterpolation<number>;
  translateY: Animated.AnimatedInterpolation<number>;
  y: number;
  maxY: number;
}>;
