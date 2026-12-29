import React, { useRef, type ReactNode } from "react";

function AnimatedView(props: { children?: ReactNode; [key: string]: unknown }) {
  return React.createElement("View", props, props.children);
}

const passthrough = <T>(value: T) => value;

export default { View: AnimatedView, Text: "Text" };
export const Easing = { in: () => passthrough, cubic: passthrough, bezier: () => passthrough };
export function useSharedValue<T>(initial: T) {
  return useRef({ value: initial }).current;
}
export function useAnimatedStyle<T>(factory: () => T) {
  return factory();
}
export const withTiming = passthrough;
export const withSequence = <T>(...values: T[]) => values[values.length - 1];
export const withRepeat = passthrough;
export const cancelAnimation = () => undefined;
