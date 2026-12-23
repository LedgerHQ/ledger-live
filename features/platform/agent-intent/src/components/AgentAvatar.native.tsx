import React, { useContext, useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, View, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { Skeleton } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import type { AgentAvatar as AgentAvatarValue } from "../display/agentAvatar";
import { AGENT_MARK_PALETTES, AGENT_MARK_SHAPES } from "../display/agentMarkDesign";
import { DOT_APPEAR_MS, MARK_TURN_MS, circleAppearDelayMs } from "../display/agentMarkMotion";
import { HeroScroll, headerCollapse, heroImageOpacity } from "./headerCollapse";

const MARK_BOX = 48;
const CIRCLE_RADIUS = 8;
const MARK_TURN_EASING = Easing.bezier(0.2, 0, 0, 1);
const DOT_OVERSHOOT_EASING = Easing.bezier(0.3, 1.2, 0.6, 1);
// Callers apply the current setting; Reanimated would apply the one from app start.
const reduceMotion = ReduceMotion.Never;

type AgentAvatarProps = Readonly<{
  avatar: AgentAvatarValue | undefined;
  size: number;
  /** Plays the appearance once on mount, even with Reduce Motion on; remount it to replay. */
  animated?: boolean;
}>;

export function AgentAvatar({ avatar, size, animated = false }: AgentAvatarProps) {
  const { colorScheme } = useTheme();
  const circles = avatar && AGENT_MARK_SHAPES[avatar.shape - 1];
  const palette = avatar && AGENT_MARK_PALETTES[avatar.palette - 1];
  if (!circles || !palette) {
    return (
      <Skeleton
        style={{ width: size, height: size, borderRadius: size / 2 }}
        testID="agent-intent-avatar-placeholder"
      />
    );
  }

  const [highlight, rest] = colorScheme === "dark" ? palette.dark : palette.light;
  const scale = size / MARK_BOX;
  const diameter = CIRCLE_RADIUS * 2 * scale;
  const dots = circles.map(([x, y, highlighted]) => {
    const style: ViewStyle = {
      position: "absolute",
      start: (x - CIRCLE_RADIUS) * scale,
      top: (y - CIRCLE_RADIUS) * scale,
      width: diameter,
      height: diameter,
      borderRadius: diameter / 2,
      backgroundColor: highlighted ? highlight : rest,
    };
    return animated ? (
      <AppearingDot key={`${x}-${y}`} style={style} delayMs={circleAppearDelayMs(x, y)} />
    ) : (
      <View key={`${x}-${y}`} style={style} />
    );
  });
  return animated ? (
    <TurningMark size={size}>{dots}</TurningMark>
  ) : (
    <View style={{ width: size, height: size }} testID="agent-intent-avatar">
      {dots}
    </View>
  );
}

function TurningMark({ size, children }: Readonly<{ size: number; children: React.ReactNode }>) {
  const turn = useSharedValue(-360);
  useEffect(() => {
    turn.set(withTiming(0, { duration: MARK_TURN_MS, easing: MARK_TURN_EASING, reduceMotion }));
  }, [turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <Animated.View style={[{ width: size, height: size }, style]} testID="agent-intent-avatar">
      {children}
    </Animated.View>
  );
}

function AppearingDot({ style, delayMs }: Readonly<{ style: ViewStyle; delayMs: number }>) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(
      withDelay(
        delayMs,
        withTiming(1, { duration: DOT_APPEAR_MS, easing: DOT_OVERSHOOT_EASING, reduceMotion }),
        reduceMotion,
      ),
    );
  }, [delayMs, progress]);
  const appear = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.get()),
    transform: [{ scale: progress.get() }],
  }));
  return <Animated.View style={[style, appear]} />;
}

// Undefined until the system answers. Reanimated's hook only knows the value from app start.
function useReduceMotion(): boolean | undefined {
  const [reduced, setReduced] = useState<boolean>();
  useEffect(() => {
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    return () => subscription.remove();
  }, []);
  return reduced;
}

export function AgentHeroAvatar({
  avatar,
  size,
  replayLabel,
}: Readonly<{ avatar: AgentAvatarValue | undefined; size: number; replayLabel: string }>) {
  const reducedMotion = useReduceMotion();
  const scrollY = useContext(HeroScroll);
  const fade = useAnimatedStyle(() => ({
    opacity: scrollY ? heroImageOpacity(headerCollapse(scrollY.get())) : 1,
  }));
  const [replays, setReplays] = useState(0);
  const mark = (
    <AgentAvatar
      key={avatar ? `${avatar.shape}-${avatar.palette}-${replays}` : "none"}
      avatar={avatar}
      size={size}
      animated={!reducedMotion}
    />
  );
  const canReplay = avatar && reducedMotion === false;
  const turnRoom = size / 6;
  const layerSize = size + 2 * turnRoom;
  return (
    <Animated.View
      // Android shows the circles' overlaps without this, and crops the layer to this view's box.
      needsOffscreenAlphaCompositing
      style={[{ width: layerSize, height: layerSize, padding: turnRoom, margin: -turnRoom }, fade]}
      testID="agent-intent-hero-image"
    >
      {canReplay ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={replayLabel}
          onPress={() => setReplays(count => count + 1)}
          testID="agent-intent-avatar-replay"
        >
          {mark}
        </Pressable>
      ) : null}
      {!avatar || reducedMotion ? mark : null}
    </Animated.View>
  );
}
