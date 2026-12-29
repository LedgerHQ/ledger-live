import React, { useContext, useEffect, useState } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { Skeleton } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import type { AgentAvatar as AgentAvatarValue } from "../display/agentAvatar";
import { mixTones } from "../display/agentDotField";
import { AGENT_MARK_PALETTES, AGENT_MARK_SHAPES } from "../display/agentMarkDesign";
import {
  AGENT_MARK_MOTIONS,
  type MarkMotion,
  type MarkNeck,
  markDotScale,
  markNecksPath,
} from "../display/agentMarkMotion";
import { HeroScroll, headerCollapse, heroImageOpacity } from "./headerCollapse";
import { useReduceMotion } from "./useReduceMotion";

const MARK_BOX = 48;
const CIRCLE_RADIUS = 8;
const AnimatedPath = Animated.createAnimatedComponent(Path);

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
  const dotStyle = (x: number, y: number, highlighted: boolean): ViewStyle => ({
    position: "absolute",
    start: (x - CIRCLE_RADIUS) * scale,
    top: (y - CIRCLE_RADIUS) * scale,
    width: diameter,
    height: diameter,
    borderRadius: diameter / 2,
    backgroundColor: highlighted ? highlight : rest,
  });
  if (animated) {
    return (
      <AppearingMark
        size={size}
        motion={AGENT_MARK_MOTIONS[avatar.shape - 1]}
        colours={[highlight, rest]}
        dotStyle={dotStyle}
      />
    );
  }
  return (
    <View style={{ width: size, height: size }} testID="agent-intent-avatar">
      {circles.map(([x, y, highlighted]) => (
        <View key={`${x}-${y}`} style={dotStyle(x, y, highlighted)} />
      ))}
    </View>
  );
}

function AppearingMark({
  size,
  motion: { durationMs, dots, necks },
  colours: [highlight, rest],
  dotStyle,
}: Readonly<{
  size: number;
  motion: MarkMotion;
  colours: readonly [highlight: string, rest: string];
  dotStyle: (x: number, y: number, highlighted: boolean) => ViewStyle;
}>) {
  const elapsed = useSharedValue(0);
  useEffect(() => {
    elapsed.set(
      withTiming(durationMs, {
        duration: durationMs,
        easing: Easing.linear,
        // Callers apply the current setting; Reanimated would apply the one from app start.
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [durationMs, elapsed]);
  const liquid = [
    { fill: rest, highlightedEnds: 0 },
    { fill: mixTones([rest, highlight], 0.5), highlightedEnds: 1 },
    { fill: highlight, highlightedEnds: 2 },
  ];
  return (
    <View style={{ width: size, height: size }} testID="agent-intent-avatar">
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${MARK_BOX} ${MARK_BOX}`}
        style={StyleSheet.absoluteFill}
        testID="agent-intent-avatar-liquid"
      >
        {liquid.map(({ fill, highlightedEnds }) => (
          <Necks
            key={highlightedEnds}
            necks={necks.filter(
              ([from, to]) => Number(from.highlighted) + Number(to.highlighted) === highlightedEnds,
            )}
            fill={fill}
            elapsed={elapsed}
            durationMs={durationMs}
          />
        ))}
      </Svg>
      {dots.map(({ x, y, highlighted, delayMs }) => (
        <AppearingDot
          key={`${x}-${y}`}
          style={dotStyle(x, y, highlighted)}
          delayMs={delayMs}
          elapsed={elapsed}
          durationMs={durationMs}
        />
      ))}
    </View>
  );
}

type Clock = Readonly<{ elapsed: SharedValue<number>; durationMs: number }>;

function Necks({
  necks,
  fill,
  elapsed,
  durationMs,
}: Readonly<{ necks: readonly MarkNeck[]; fill: string }> & Clock) {
  const animatedProps = useAnimatedProps(() => ({
    d: markNecksPath(necks, elapsed.get(), durationMs),
  }));
  return <AnimatedPath fill={fill} animatedProps={animatedProps} />;
}

function AppearingDot({
  style,
  delayMs,
  elapsed,
  durationMs,
}: Readonly<{ style: ViewStyle; delayMs: number }> & Clock) {
  const appear = useAnimatedStyle(() => ({
    transform: [{ scale: markDotScale(elapsed.get(), delayMs, durationMs) }],
  }));
  return <Animated.View style={[style, appear]} />;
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
  return (
    <Animated.View
      // Android shows the circles' overlaps without this.
      needsOffscreenAlphaCompositing
      style={[{ width: size, height: size }, fade]}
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
