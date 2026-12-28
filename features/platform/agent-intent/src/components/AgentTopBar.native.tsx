import React, { type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { type SharedValue, useAnimatedStyle } from "react-native-reanimated";
import type { AgentAvatar } from "../display/agentAvatar";
import { AgentAvatar as AgentMark } from "./AgentAvatar";
import {
  barLift,
  barMarkScale,
  barMarkSlot,
  barTitleTransform,
  collapsedTitleOpacity,
  headerCollapse,
} from "./headerCollapse";

const MARK_SIZE = 24;

export type AgentPageScroll = SharedValue<number>;

export function AgentTopBarButton({
  scrollY,
  children,
}: Readonly<{ scrollY: AgentPageScroll; children: ReactNode }>) {
  const lift = useAnimatedStyle(() => ({
    transform: [{ translateY: barLift(headerCollapse(scrollY.get())) }],
  }));
  return (
    <Animated.View testID="agent-intent-top-bar-button" style={lift}>
      {children}
    </Animated.View>
  );
}

export function AgentTopBarTitle({
  avatar,
  scrollY,
  emptyAtRest = false,
  style,
  children,
}: Readonly<{
  avatar: AgentAvatar | undefined;
  scrollY: AgentPageScroll;
  emptyAtRest?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}>) {
  const title = useAnimatedStyle(() => {
    const collapse = headerCollapse(scrollY.get());
    return {
      opacity: emptyAtRest ? collapsedTitleOpacity(collapse) : 1,
      transform: barTitleTransform(collapse),
    };
  });
  const slot = useAnimatedStyle(() => barMarkSlot(headerCollapse(scrollY.get())));
  const mark = useAnimatedStyle(() => {
    const collapse = headerCollapse(scrollY.get());
    return {
      opacity: emptyAtRest ? 1 : collapsedTitleOpacity(collapse),
      transform: [{ scale: barMarkScale(collapse) }],
    };
  });
  return (
    <Animated.View
      needsOffscreenAlphaCompositing
      testID="agent-intent-top-bar-title"
      style={[
        { flexDirection: "row", alignItems: "center", justifyContent: "center" },
        style,
        title,
      ]}
    >
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        testID="agent-intent-top-bar-mark"
        style={[{ height: MARK_SIZE, alignItems: "center" }, slot]}
      >
        <Animated.View
          needsOffscreenAlphaCompositing
          testID="agent-intent-top-bar-mark-image"
          style={[{ width: MARK_SIZE, height: MARK_SIZE }, mark]}
        >
          <AgentMark avatar={avatar} size={MARK_SIZE} />
        </Animated.View>
      </Animated.View>
      {children}
    </Animated.View>
  );
}
